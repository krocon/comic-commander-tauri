# Server mode – Comic Commander without a window

**English** · [Deutsch](server-de.md)

> For a NAS or a home server (Docker, Unraid): Comic Commander runs as a service, you open the interface in the
> browser. Design: `prompts/done/016-unraid-docker.design.md` (German).
> Unraid step by step: [`unraid.md`](unraid.md).

## Overview

The same Rust core as in the desktop app, the same Angular frontend – only the way between them is HTTP instead of
Tauri IPC. One container, one process, no WebKit.

```
Browser (PC, tablet)                               Container ghcr.io/krocon/comic-commander
┌───────────────────────────┐   HTTP :8080        ┌──────────────────────────────────────────────┐
│ Angular frontend          │ ──────────────────▶ │ comic-commander-server (Rust, axum)          │
│  POST api/<command>       │  JSON, events as    │  guard   host · origin · password            │
│  <img src="cover/…">      │  a response stream  │  api     commands → AppCore (cc_lib)         │
│  <img src="page/…">       │ ◀────────────────── │  images  covers, pages, download             │
└───────────────────────────┘                     │  web     the built frontend                  │
                                                  └──────┬───────────────────────┬───────────────┘
                                             /config (rw)│                       │/comics (ro)
                                   categories.json, reading-state.json,     the collection –
                                   settings.json, cache/ (covers, pages)    never written to
```

## Quick start

```bash
docker run -d --name comic-commander -p 8080:8080 \
  -e PUID=1000 -e PGID=1000 \
  -v /path/to/comics:/comics:ro \
  -v /path/to/appdata:/config \
  ghcr.io/krocon/comic-commander:latest
```

Then open `http://<server>:8080`: the first start offers `/comics` as a category. With Compose:
[`docker/docker-compose.yml`](../docker/docker-compose.yml).

Building and checking it yourself (in the repository):

```bash
docker build -t comic-commander:dev .
docker/smoke-test.sh comic-commander:dev      # start, scan, cover, access protection, restart, stop
```

## Folders

| In the container | Content | Access |
|---|---|---|
| `/comics` | the collection; map further shares **below** it (`/comics/manga`) | read-only is enough – nothing is written there unless you switch on [moving duplicates](#cleaning-up-duplicates) or [importing](#importing-and-filing-books) |
| `/config` | `categories.json`, `reading-state.json`, `settings.json`, optionally `keymap.json` | writable; **map it**, otherwise everything is gone with the container |
| `/config/cache` | covers (≤ 2 GiB), unpacked pages (≤ 1 GiB), scan results | may be deleted at any time; move it elsewhere with a path of its own + `CC_CACHE_DIR` |

The container starts as root only to hand `/config` to the user `PUID:PGID` (Docker creates mapped folders as
root), and then gives up its privileges for good (`setpriv`, no new privileges). Started with `--user` the server
runs as that user right away – then `/config` must belong to it already. Three notes:

- If the folder behind `CC_CONFIG_DIR` or `CC_CACHE_DIR` belongs to somebody else, the start hands it **with
  everything in it** to `PUID:PGID` (`chown -R`). So map a folder of its own there, never one with other data.
- `PUID=0` is possible, but then the server runs as root and gives up nothing (the log warns). Better enter the
  owner of the comics.
- The config and cache folders must not lie inside the library (and the other way round) – the server tidies up in
  its own folders; if they overlap with the library it does not start.

## Settings (environment variables)

| Variable | Default in the image | Meaning |
|---|---|---|
| `PUID` / `PGID` | `99` / `100` | user and group of the server (Unraid: `nobody:users`; desktop Linux mostly `1000`/`1000`) |
| `UMASK` | `022` | permissions of new files in `/config` |
| `CC_PASSWORD` | – | set → the browser asks for a password (HTTP Basic, any user name) |
| `CC_ALLOWED_HOSTS` | – | further host names the server answers to (comma-separated), e.g. the domain of the reverse proxy or `tower.fritz.box`; `*` switches the check off |
| `CC_LIBRARY_ROOTS` | `/comics` | folders categories may lie in (several separated by `:` like `PATH`) |
| `CC_CONFIG_DIR` | `/config` | configuration (required) |
| `CC_CACHE_DIR` | `/config/cache` | cache |
| `CC_PORT` / `CC_BIND` | `8080` / `0.0.0.0` | port and address inside the container (the host port is set by the port mapping) |
| `CC_MAX_OPEN_BOOKS` | `8` | books the reader keeps open at once (1–64); an open PDF is held in memory as a whole |
| `CC_DUPLICATES_MOVE_DIR` | – | set → browsers may move duplicates into this folder ([below](#cleaning-up-duplicates)); needs `CC_PASSWORD` and a writable collection |
| `CC_IMPORT_DIR` | – | set → browsers may file new books from this folder into the collection, group loose ones and remove empty folders ([below](#importing-and-filing-books)); needs `CC_PASSWORD` and a writable collection |
| `CC_WEB_DIR` | `/app/web` | the built frontend |

Wrong values end the start with a message in the log (`docker logs comic-commander`).

## Access and security

The server is meant for **your own network**: without `CC_PASSWORD` everybody who reaches it may read, change
categories and start jobs – and download every file below `/comics` that has one of the extensions of a category
(also `.zip`, `.pdf`, `.rar` if you add them). **Map only folders with comics**, no shares that also hold backups or
private PDFs. Always active:

- **Host name check** (against DNS rebinding): the server answers only to IP addresses, `localhost`, names without a
  dot (`tower`), `*.local`, `*.lan`, `*.home`, `*.home.arpa`, `*.internal` and the names in `CC_ALLOWED_HOSTS`.
  Otherwise: `403` with a note which name is missing – the same line is in the log.
- **Origin check**: the server takes commands only from its own pages (a header of its own and JSON, plus `Origin`
  and `Sec-Fetch-Site`). A foreign web page cannot read or embed covers, pages and downloads: every answer carries
  `Cross-Origin-Resource-Policy: same-origin`, and over HTTPS and `localhost` the server also refuses such requests
  itself (browsers do not send `Sec-Fetch-Site` over plain HTTP).
- **Library roots**: categories only below `/comics`. A link inside the collection does not lead out either: the
  scan never follows links to folders, and a link to a file outside is neither listed nor served.
- A strict Content Security Policy, no CORS, limits for requests (2 MiB), event streams (32) and downloads (16).
- Books are hostile input – the same limits as in the desktop app (entries, sizes, pixels, time).
- The server **never changes a book**, and as it comes it never writes into the library. Two variables let it move
  books: `CC_DUPLICATES_MOVE_DIR` and `CC_IMPORT_DIR`. It deletes a book in one case only: a new copy in the import
  folder that the library already has, compared again right before.

**Password**: `CC_PASSWORD` protects everything except `GET /api/health`. HTTP Basic sends the password with every
request – outside your own network only behind HTTPS. A wrong password is answered with a delay of one second, but
that **hardly slows down guessing** (many attempts at once, no lock-out): choose a long, random password, and from
outside also use the access list or the lock-outs of the reverse proxy.

**No protection against overload**: the limits (512 connections, 32 event streams, 16 downloads) apply to everybody
together. Whoever reaches the server can occupy them with hanging connections until they close them – one more
reason to run it only in your own network or behind a proxy.

**HTTPS and access from outside**: the server does not speak TLS. Put a reverse proxy in front of it, e.g. Nginx
Proxy Manager on Unraid:

1. Create a proxy host: domain `comics.example.com`, scheme `http`, forward host = IP of the server, port `8080`.
2. Tab SSL: request a certificate, switch on “Force SSL” and “HTTP/2 Support”.
3. On the container set `CC_ALLOWED_HOSTS=comics.example.com` – and `CC_PASSWORD` or an access list of the proxy.

The proxy must pass the `Host` header on (the default in NPM). Answers are not buffered
(`X-Accel-Buffering: no`), event streams work without further settings. Running under a sub-path
(`https://example.com/comics/`) is not supported.

## Different in the browser than in the desktop app

| Desktop | Browser |
|---|---|
| choose a folder in the dialog of the system | a list of the server's folders in the categories dialog (“Choose…”), only below `/comics` |
| import the old `config.json`: file dialog of the system | choose a file in the browser; its paths must be right inside the container |
| “Open with default app”, “Show in Finder”, “Copy path” | **Download** (book menu, menu “File”, command palette) |
| native menu on macOS | a menu bar in the window on every system (`F10`) |
| full screen of the window | full screen of the browser (`F11`, `⌘ + Ctrl + F`, button in the reader); `Esc` ends it |
| “Quit” | not there |
| view state per category | stored in the browser – each device has its own |
| reading positions | on the server – the same on all devices |
| duplicates: spare copies go to the trash | **never deleted** by the server; a script to run yourself, or – if you allow it – moving into a duplicates folder ([below](#cleaning-up-duplicates)) |
| “Open with Comic Commander” | desktop app only |

**Settings** (`Ctrl/⌘ + ,`): language, colour scheme, grid and reader belong to the **device** and stay in its
browser; cache limits, using old thumbnails next to the books, threads and “thumbnails after the scan” belong to the
**server** (`settings.json` under `/config`) and apply to everybody. “Threads” is the number of covers the thumbnail job
makes at once: 0 picks one that fits the machine, at most 4; up to 16 are faster on a fast processor with an SSD, need
more memory (about 600 MB with 16) and can be slower on a single hard disk. Export downloads a file, import reads a file you
choose. The setting “write new covers next to the books” does not exist in the browser.

**Keyboard**: the shortcuts of the app also work in the browser. Checked in the Chromium of the Claude app (macOS):
`⌘ + R` (scan again instead of reloading), `⌘ + F` (filter), `⌘ + Plus/Minus` (cover size), `⌘ + Shift + B`,
`⌘ + Shift + P`, arrows, `Enter`, `Esc`, letters in the reader. What a browser keeps for itself never reaches the
page – certainly `Ctrl/⌘ + W`, `T`, `N`, `Q`; depending on the browser also `Ctrl/⌘ + 1…9`, `Ctrl/⌘ + ,` and `F11`
(everything is also in the menu bar and the command palette). In Chrome 159 (macOS)
arrows, `Enter`, `Esc` and `n`, `1`, `2`, `3`, `+` in the reader work; the combinations with `⌘` have not been tried
there, Firefox and Safari not at all. Your own shortcuts: `keymap.json` in `/config` (as in the desktop app, applies to
all devices).

## Several devices

- Several browsers can read at the same time; a scan runs only once per folder, further openers join it.
- A **thumbnail job** goes on running on the server when the tab is closed; every device that opens the page shows
  it and can pause or cancel it. A running duplicate search is joined the same way. When it ends while no page is open,
  the server keeps its result: open the page again and the toolbar shows “Duplicates: … groups” as soon as the folder is
  read. It keeps the last search only, and only until it is started again.
- When the server is started again (an update of the container), it no longer knows the open books of the old pages:
  open pages show “The server was started again” with a button to reload.

## Cleaning up duplicates

The server never deletes a book of the collection. Two ways to get rid of copies:

**A script you run yourself** – works with a read-only collection. In the duplicates view choose “Export script…” (under “More…” when the server may move copies),
enter the folder for the copies and switch on “Replace the beginning of the paths”: in the container the library is
called `/comics`, on the host for example `/mnt/user/Media/comics`. The dialog shows the first steps
and remembers these paths for the next time (per category, in this browser). “Download”
saves the file on your computer. With `CC_PASSWORD` there is also “Store on the server”: it puts the file into
`/config/exports/` (at most 50 files and 256 MB; clean up there yourself). Read it, then run it on the host with `sh <file>`. The script checks every file again; a second
run does no harm. Comic Commander never runs a script.

**Let the server move copies** – one click (“Clean up … copies”) and a question, off by default. The container then needs
- `CC_DUPLICATES_MOVE_DIR`, e.g. `/comics/_Duplicates` – a folder that exists and is empty at the first start,
- `CC_PASSWORD` – without it the server does not start,
- the collection mounted **writable** (without `:ro`).

The folder has to be **inside the same mount** as the comics: two mounted folders count as two drives, even when they
lie on the same disk, and files are only renamed, never copied (“The duplicates folder is on another drive”). The
server marks the folder with a file `.cc-duplicates`; scans leave a marked folder out. It moves only copies with the
same bytes or the same pages throughout, keeps their path below the category, never replaces a file and never empties
the folder – you do that. The browser cannot choose another folder. The log gets one line per run with the number of
books and their size, no names. Anybody who knows the password can move copies this way. Folders that a move leaves empty
are removed.

## Importing and filing books

Copy new comics into one folder, press a button, and the server proposes where each of them belongs. Off by default;
the container needs

- `CC_IMPORT_DIR`, e.g. `/comics/_Imports` – a folder that exists. At the first start it must be empty or have “import”
  in its name: the server marks it with a file `.cc-imports`, and scans leave a marked folder out.
- `CC_PASSWORD` – without it the server does not start,
- the collection mounted **writable** (without `:ro`), the import folder **inside the same mount** – files are only
  renamed, never copied,
- for replacing an old book by a better new one also `CC_DUPLICATES_MOVE_DIR`.

**File → Import new comics…** (or the button in the toolbar) looks and shows a plan. **Nothing changes before you
press “Carry out”.** For every book you can choose another place, or let it lie.

- **Where a book goes**: into the folder its series already has; else into a new folder built the way the collection
  is built. The server reads that order from your folders, per top folder: `a/ab/Series`, `a/Series`, `Series` or no
  folders at all, which words do not count (`Die Schlümpfe` → `s/sc/`), folders per year. If the collection has no
  order yet, it proposes `a/ab/Series`. With “New folders” you choose another shape; the choice is kept.
- **Several top folders** (one per language, for example): the server goes by the series and by the words in the file
  name. When it is not sure it asks, and the book stays until you choose. Or sort beforehand: whatever lies in
  `_Imports/german/` goes to `german/`.
- **Books you already have**: the rules are those of “Find duplicates”. If the old one is as good, the new copy is
  **deleted for good** – or moved into the duplicates folder, you choose in the dialog. If the new one is better, it
  takes the place of the old one, and the old one goes to the duplicates folder; it is never deleted. The server
  decides on its own only for the same bytes or the same pages throughout; anything less certain it only shows.
  Deleting is stricter still: the book that stays must have every page of the new copy (up to two
  extra pages at the beginning or end, usually from the scanner, aside) and no broken one.
- Books that cannot be read, that name no series, or whose name is taken stay in the import folder.

**File → Group loose comics…** is the same plan for books of the collection that lie beside its folders, and for volumes
that have a folder each (`g/go/godzilla 01 carlsen`, `g/go/godzilla 02 carlsen` … become `g/go/godzilla`). It does more
than that:

- **Folders of the same series** go together: `Betty & Dodge` and `Betty und Dodge`, `Die Raecher` and `Die Rächer`,
  `OnkelDagobert` and `Onkel Dagobert`, `Frostfeuer Band` and `Frostfeuer`. One of the folders stays, the one with the
  better written name, and the books of the others move into it. Clear the box of a folder that shall stay as it is.
- **Perhaps the same series**: names with one letter changed, an umlaut lost or an `and` missing are listed, but not
  checked – `Atlantis` and `Atlantic`, `King Kong` and `King und Kong` look just as much alike as two spellings of one
  name. The same goes for names that differ only by a blank, or by a word like `Bd` or `Nr` at the end, when both folders
  have the same volumes and none of them has the same title in both (`Miracleman`, `Miracle Man`).
- **Books whose names say no series** (`024 - The big flood.cbr`, each in a folder of its own): choose those of one series,
  type its name, press “Assign”. They go into its folder – the one that is there, or a new one.
- **Empty folders are removed**, the ones that were there before and the ones the run leaves behind. The plan lists the
  former; the folder of a drive that is not mounted right now looks empty, too, so look through that list.

A book whose file name is taken at the new place stays, and so does its folder. Reading positions, covers and what the
duplicate search knows go along. The series view of the app compares names in the same way.

**File → Regroup comics…** brings the folders of the series into another order: `a/ab/Series`, `a/Series` or `Series`.

1. Choose the whole category or one top folder (only `german`, for example). The dialog shows the order it recognised.
2. Choose the new order. The plan lists every folder with its old and its new place and the number of its books; a filter
   finds one, and each can be left out. Nothing moves before “Move the folders”.
3. Whole folders move, with everything in them; their names and the files in them stay as they are. Only the letter
   folders above change, and those that are empty afterwards go – like the empty folders that were there before; the
   plan lists them.

What is not clearly the folder of a series stays where it is – loose books, heaps, folders whose name begins with `_`, the
import and the duplicates folder –, and the dialog says how many there are. If something already lies at the new place, the
folder stays: this command never merges, copies or deletes folders with something in them. Reading positions, covers and what the duplicate search knows
go along, so nothing is read anew. A run can be paused and cancelled between two folders; look again to go on with the
rest.

**Undo**: the last run of “Group loose comics…” or “Regroup comics…” is kept in `/config/regroup/`. Open the same dialog
again and choose “Undo…”: the plan shows the way back, by the same rules. Only the last run can be taken back, whichever
of the two it was, also after a restart of the server. Folders that were empty before the run do not come back.

**File → Remove empty folders…** lists folders without any file (`.DS_Store`, `Thumbs.db` and `desktop.ini` do not
count) and removes them after a click. The import folder, the duplicates folder and the category itself stay. The folder
of a drive that is not mounted right now looks empty, too – look through the list.

The log gets one line per run with numbers, no names. Anybody who knows the password can do all this.

## Without Docker

```bash
pnpm install && pnpm build                       # frontend → dist/comic-commander-tauri/browser
pnpm server:build                                # src-tauri/target/release/comic-commander-server
CC_CONFIG_DIR="$HOME/.config/comic-commander-server" \
CC_WEB_DIR="$PWD/dist/comic-commander-tauri/browser" \
CC_LIBRARY_ROOTS="$HOME/Comics" \
  src-tauri/target/release/comic-commander-server   # http://127.0.0.1:8080
```

Without `CC_BIND` the server listens only on `127.0.0.1`. Another address requires `CC_LIBRARY_ROOTS` – otherwise
every archive and PDF of the computer would be only one category away for the whole network. `--help` names all
variables, `--healthcheck` asks the running server (exit code 0 = healthy).

## Interface (for the curious)

`POST /api/<command>` with the arguments as JSON and the header `X-CC-Request: 1` – the same names as the Tauri
commands (`docs/architecture.md`, German). Commands with events (`open_category`, `open_book`,
`start_generate_thumbs`, `start_find_duplicates`, `start_move_duplicates`, `start_filing_plan`, `start_filing`,
`attach_job`) answer as `text/event-stream`: `result`, then
`message` per event, `end` at the end. Images: `GET /cover/<category>.<book>.<size>`,
`GET /page/<token>.<page>.<width>`, `GET /download/<category>.<book>`. `GET /api/health` →
`{ status, version, instance }`. The interface belongs to the frontend and may change with every version.

## Limits

- No user accounts: one set of reading positions for everybody, one password for everybody.
- An interface for mouse and keyboard; on a tablet what grid and reader can do today works (tapping, swiping).
- HTTP/1.1: six connections per browser to the server – a running scan and a job each occupy one. HTTP/2 through the
  reverse proxy gives more.
- No OPDS, no offline use.
