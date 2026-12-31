# Comic Commander

**English** · [Deutsch](README-de.md)

![Comic Commander – your comics as a wall of covers](docs/images/comic-commander.png)

A comic browser for **macOS, Windows and Linux**: it shows a comic collection (CBZ, CBR, CB7, CBT, PDF) as a grid of
**cover thumbnails** and opens the books in a built-in reader.

A new edition of the comic server *comiccommander* (Angular + NestJS) as a desktop app with **Tauri 2**,
**Angular 22** (zoneless, signals) and **Rust** – in the same architecture as
[files-and-folders-tauri](https://github.com/krocon/files-and-folders-tauri). The cover grid is a
[GuiExpert Table](https://github.com/guiexperttable/mono) in cover-grid mode.

> **Status:** everything that was planned is done – cover grid and shelf, series, a reader (PDF too) with zoom and
> rotation, thumbnails in a batch, finding and cleaning up duplicates, settings, English/German, colour schemes,
> menu bar, command palette and keyboard shortcuts; plus a **server mode for a NAS and Unraid** (Docker, the
> interface in the browser). The feature prompts are listed in [`prompts/README.md`](prompts/README.md) (German), the
> comparison with the old Comic Commander is in [`docs/feature-parity.md`](docs/feature-parity.md) (German).

Unraid® is a registered trademark of Lime Technology, Inc. This application is not affiliated with, endorsed, or sponsored by Lime Technology, Inc.

## What works

- **Categories** as in the old Comic Commander: a folder per category (`baseDir`), the file types
  (`.cbz .cbr .cb7 .cbt .pdf .zip .rar .7z .tar`), title, icon, thumbnail sizes and an initial filter – created,
  changed, sorted and removed while the app runs, in the dialog “Manage categories”; folders are chosen in the native
  dialog.
- **Import of the old `config.json`** with a preview (missing folders, duplicates and unsupported types are shown).
- **Scan**, recursive, in Rust; the next time the list appears at once from the cache and is refreshed in the
  background. Nothing is written into the comic folders. If a folder cannot be reached, its last state stays visible.
- **Covers** from CBZ, CBR (RAR4, RAR5, also a CBR that is really a ZIP), CB7 and CBT – recognised by content, not by
  extension. The title page: an image with `cover` in its name, else the first image in natural order. Thumbnails
  the old Comic Commander left behind (`Band.jpg`, `Band_xl.jpg`) are used; new covers live in the app cache (2 GiB
  at most, adjustable) and are there at once on the next start. Broken or encrypted books show their format.
- **Cover grid**: borderless across the whole width, the toolbar floats above it. Filter as in the old Comic
  Commander (`asterix obelix` = one of them, `+asterix` = must, `-album` = must not); `göttin` finds `goettin`, too, and
  the other way round. **Words in quotes** must stand
  one right after the other: `'der planet ohne'` finds `Der_Planet_ohne_Wiederkehr` and `der-planet-ohne`, but not
  `Der rote Planet ohne …`; whole words, `"…"` works as well, also `+'…'` and `-'…'`. “Thumb size” from the category,
  order by folder and name, file name, date or size. The app remembers filter, size, order and position per
  category. On Retina displays the large covers are loaded automatically.
- **Series and folders**: three views (toolbar buttons or `Ctrl/⌘ + Shift + L / S / D`) – all books, **by series**
  (one tile per series with the cover of its first volume, the count and the reading progress; a click shows the
  volumes in order) and **by folder** (breadcrumb, `Backspace` goes up one level). Series and number come from the
  **`ComicInfo.xml`** inside the book (ComicRack; read in the background after the scan and kept in the cache), else
  from the name (`Serie 01 - Titel (Verlag 2015)`, `Serie #12`, `Serie Band 3`, `Spirou T01`, `Batman v2 012`,
  `005_Bessy_…` in the folder `Bessy`). Filter by field: `series:asterix`, `series:"im roten bereich"`,
  `year:1990-1999`, `writer:`, `publisher:` (also with `+`/`-`); order “Series and number”. Books with
  `Manga=YesAndRightToLeft` are read right to left.
- **Shelf** (toolbar button 📖, menu “View → Look: shelf” or `Ctrl/⌘ + Shift + B`): instead of the borderless grid
  the books stand on wooden boards in front of a wooden back wall, like in the iBooks shelf – with spines, shadows
  and their real proportions; empty boards go on to the end of the window, books without a cover appear in a linen
  binding with their title. Everything else (filter, views, sizes, keyboard, reading) works as in the grid; the
  choice is remembered per category.
- **Actions per book** (click, space bar or right click): open with the default app, show in Finder, filter the
  series, open its folder in the folder view, copy the path – with their shortcuts next to them.
- **Reader** (`Enter`/double click): single page or continuous; zoom **Fit width, Fit height, Fit page, Full size**
  or free (zoom slider, `+`/`-`, Ctrl/⌘ + mouse wheel, pinch); read large pages screen by screen in rows before
  turning, drag with the mouse; **rotate** left/right (remembered per book); click into the left/right third, swipe,
  slider, manga (right → left), full screen. The toolbar with quiet icons fades out while reading and comes back when
  the mouse reaches the upper edge (`T` keeps it). Pages come straight from the book – JPEG, PNG, WebP, GIF, BMP; 7z
  and solid RAR are unpacked once into the app cache (limited to 1 GiB, the oldest go first). The last page of every
  book is remembered (`reading-state.json`), the grid shows the progress as a bar on the cover.
- **PDF**: covers and pages, rendered in Rust (`hayro`, no external programs); for scanned PDFs the embedded JPEG is
  shown directly. Encrypted PDFs are not opened.
- **Generate thumbnails** (category menu → “Generate thumbnails…”): all missing covers of one or all categories in
  the background, with progress, time left, pause and cancel; the toolbar shows the state, books that failed are
  listed at the end. A cancelled run goes on where it stopped.
- **Menu bar**: File, View, Category, Read (Windows/Linux also Help) – a native menu on macOS, a menu bar in the
  window elsewhere (`F10`). Every function is an action; menu, context menu, shortcuts and the **command palette**
  (`Ctrl/⌘ + Shift + P`, search by name) show the same ones. “About” shows version and platform.
- **Your own shortcuts** in `keymap.json` in the app's config folder (e.g.
  `~/Library/Application Support/io.github.krocon.comiccommander/` or `~/.config/io.github.krocon.comiccommander/`):
  `{"version": 1, "bindings": {"book.copyPath": ["Mod+Shift+K"], "app.quit": []}}` – replaces the shortcuts of the
  action (`[]` removes them; `Mod` = ⌘ or Ctrl).
- **Duplicates** (File → “Find duplicates…”): finds, in one category, identical files, the same book in another
  format or packed again (by comparing its first pages, also PDF ↔ CBZ), the same volume in **another scan** (by
  comparing all pages of likely candidates) and equal names (`Band 01.cbr` / `Band 1.cbz`). The groups stand side by side with cover, format, size, pages and path; rules suggest which copy
  stays (no pages missing, no “copy” in the name, CBZ, larger pages, no extra scanner pages, the shorter path – each
  can be switched off and reordered). A search can be cancelled: what it found so far is shown, the next one goes on. Byte-identical copies are marked on their own, and other scans when nearly all pages agree (only below the same top folder, never the one with clearly larger pages); the others are suggestions you confirm per group.
  Spare copies go to the **trash** or into a **duplicates folder** after a question, cover images next to them go
  along; every file is checked again right before, the copy that stays is never touched. Or export a **shell script**
  that you read and run yourself. The server never deletes a book of the collection; moving copies into a folder is possible there only
  when its operator allows it ([`docs/server.md`](docs/server.md#cleaning-up-duplicates)).
- **Import** (server only, File → “Import new comics…”): new books in one folder are filed into the collection. The
  order is read from your own folders (`a/ab/Series`, `Series`, per language …), books you already have are found, and a
  plan shows everything before anything moves. Also: group loose books, put folders of one series
  together (`Betty & Dodge`, `Betty und Dodge`), bring the folders of the series into another order (`a/ab/Series` ⇄
  `a/Series` ⇄ `Series`) – empty folders go, and the last run can be undone
  ([`docs/server.md`](docs/server.md#importing-and-filing-books)).
- **“Open with Comic Commander” & default app**: the packages register the app for `.cbz`, `.cbr`, `.cb7`, `.cbt`,
  and in **Settings → General** (or File → “Set as default app for comics…”, also in the command palette) you can
  check and set Comic Commander as the default app for all four comic formats or individual ones. A book opened that
  way appears right in the reader.
- **Settings** (`Ctrl/⌘ + ,`): language, colour scheme, file name under the covers, look and cover size of new
  categories, reader (mode, zoom, reading direction, pages loaded ahead), thumbnails (automatically after the scan,
  threads, use old thumbnails next to the books or – only if you ask for it – put new ones there), cache limits and
  “clear cache”, export/import as a file. Every change works at once; the dialog has a search.
- **41 languages**, switched without a restart (default: the language of the system) – texts, menus, numbers and dates:
  Albanian, Basque, Belarusian, Bosnian, Bulgarian, Catalan, Croatian, Czech, Danish, Dutch, English, Estonian, Finnish,
  French, Galician, German, Greek, Hungarian, Icelandic, Irish, Italian, Latvian, Lithuanian, Luxembourgish, Macedonian,
  Maltese, Montenegrin, Norwegian, Polish, Portuguese, Romanian, Russian, Serbian (Cyrillic and Latin), Slovak, Slovenian,
  Spanish, Swedish, Turkish, Ukrainian, Welsh. All but English and German are machine-made – corrections are welcome
  ([`src/app/core/i18n/texts/`](src/app/core/i18n/texts/)).
- **Five colour schemes**: Dark (default), Light, like the system, plus **Paper** and **Ink** for comics.
- **Server mode** (Docker, Unraid): the same interface in the browser, the collection stays on the NAS – see
  “On a NAS” below.
- Natural order (`Band 2` before `Band 10`); umlauts are treated alike in both Unicode forms.

### Keyboard shortcuts

| Key | Function |
|---|---|
| Arrow keys, `Home`/`End`, `Page ↑/↓` | cursor in the grid |
| `Enter` / double click | read the book (PDF too); open a series/folder (also by click) |
| `Backspace`, `Alt + ↑`, `Esc` (empty filter) | up one level (series and folder view) |
| `Ctrl/⌘ + Shift + L / S / D` | view: all books / by series / by folder |
| `Ctrl/⌘ + Shift + B` | look: grid ⇄ shelf |
| `Space`, `Shift+F10`, right click | actions for the book |
| typing | jumps into the filter; `Esc` empties it |
| `Ctrl/⌘ + F` | filter |
| `Ctrl/⌘ + Plus / Minus` | bigger / smaller covers |
| `Ctrl/⌘ + R` | scan the category again |
| `Ctrl/⌘ + O` · `Ctrl/⌘ + Shift + R` · `Ctrl/⌘ + Shift + C` | open the book with the default app · show in the file manager · copy the path |
| `Ctrl/⌘ + Shift + P` | command palette |
| `Ctrl/⌘ + ,` | settings |
| Duplicates: `↑`/`↓`, `←`/`→`, `Enter`, `Space`, `Delete`, `Esc` | group, copy, keep, mark, trash …, close |
| `F10` (Windows/Linux) | menu bar (`←`/`→`, `↓`, `Enter`, `Esc`) |
| `Ctrl + Q` / `⌘ + Q` | quit |
| `Ctrl/⌘ + 1 … 9` | choose category 1 … 9 |
| menu button, `↓`/`Enter` | open the category menu (`↑`/`↓`, `Enter`, `Esc`) |
| Dialog: `Ctrl/⌘ + Enter`, `Esc` | save, cancel; list: `Alt + ↑/↓` moves |

**In the reader**

| Key | Function |
|---|---|
| `→` `↓` `n` `Space` `Page ↓` | next (a high page: scroll first) |
| `←` `↑` `b` `Shift+Space` `Page ↑` | back |
| `Ctrl/⌘ + arrow`, `Home`/`End` | first / last page (manga: `←` = last) |
| `S` / `M` | single page ⇄ continuous / manga (`←`/`→` and the click thirds mirrored; for a manga by ComicInfo only for that book) |
| `1` `2` `3` `4` | Fit width / Fit height / Fit page / Full size (also `Ctrl/⌘ + 0`) |
| `W` / `Shift+W` | next / previous zoom mode |
| `+` / `-`, `Ctrl/⌘ + mouse wheel` | zoom in / out (free) |
| `Z` | show the zoom slider |
| `R` / `L` (`Shift+R`) | rotate right / left |
| `T` | always show the toolbar |
| `]` / `[` | next / previous book of the filtered list (in a series: the next volume) |
| `F11`, `⌘ + Ctrl + F` | full screen |
| `Esc` | leave full screen, else back to the grid (to the same place) |

## Installation

Packages for macOS (`.dmg`, Apple Silicon + Intel), Windows (`-setup.exe` without admin rights, `.msi`) and Linux
(`.deb`, `.rpm`, `.AppImage`) are under [Releases](https://github.com/krocon/comic-commander-tauri/releases).
They are **not signed** yet: on macOS start the app the first time with right click → Open, on Windows choose
“More info” → “Run anyway” in SmartScreen. How a release is made: [`docs/release.md`](docs/release.md) (German).

Please use Comic Commander only with comics you are entitled to have: books of your own that you scanned yourself,
DRM-free purchases or freely licensed comics.

## On a NAS (Docker, Unraid)

Comic Commander also runs **without a window** as a service: a container (one process, no WebKit) serves the same
interface in the browser – on the PC and on the tablet. The same Rust core, the same frontend; only the way between
them is HTTP instead of Tauri IPC.

```bash
docker run -d --name comic-commander -p 8080:8080 \
  -e PUID=1000 -e PGID=1000 \
  -v /path/to/comics:/comics:ro \
  -v /path/to/appdata:/config \
  ghcr.io/krocon/comic-commander:latest
```

Then open `http://<server>:8080` – the first start offers `/comics` as a category. The image
(amd64 + arm64) is published with every release.

- **Unraid** step by step (template for “Add Container”, appdata, updates): [`docs/unraid.md`](docs/unraid.md).
  This has not been fully accepted on a real Unraid server yet.
- **Operation** (settings, password, reverse proxy, several devices): [`docs/server.md`](docs/server.md).
- The collection is not written to (`:ro` is enough) – unless you let the server move
  duplicates or import new books; categories, reading positions and the cache live under `/config`.
- Meant for **your own network**: without `CC_PASSWORD` everybody who reaches the server may read. From outside only
  behind a reverse proxy with HTTPS.
- Different in the browser: folders are chosen from a list of the server; instead of “Open with default app”, “Show
  in Finder” and “Copy path” there is **Download**; the menu bar is in the window on every system (`F10`);
  duplicates are not deleted, but moved into a folder if you allow it, or cleaned up by a script; reading positions are the same on all devices, the view state and the
  settings of the device are kept per browser. Shortcuts like `Ctrl/⌘ + W`, `T`, `N`, `Q` stay with the browser.

## Development

Requirements: Node ≥ 22.22.3, pnpm 10, Rust stable ≥ 1.93, the Tauri prerequisites of your OS
([guide](https://v2.tauri.app/start/prerequisites/)).

```bash
pnpm install
pnpm tauri dev      # the app with a dev server (port 1430)
pnpm check          # version, script tests, format, lint, tests, build, cargo fmt/clippy/test, licence notices
```

The server without Docker: `pnpm build && pnpm server:build`, then start the binary with `CC_CONFIG_DIR`,
`CC_WEB_DIR` and `CC_LIBRARY_ROOTS` ([`docs/server.md`](docs/server.md#without-docker)). Check an image:
`docker/smoke-test.sh comic-commander:dev`.

More commands, the architecture rules and the layout of the project: [`CLAUDE.md`](CLAUDE.md),
[`docs/architecture.md`](docs/architecture.md) (both German).

## Licence

MIT © 2026 Marc Kronberg – see [`LICENSE`](LICENSE).
The shelf is inspired by the tutorial “Create an iBook Inspired Bookshelf Mock-up” by
[Naldz Graphics](https://naldzgraphics.net/how-to-create-an-ibook/) – thank you! Licences of the parts that ship with
the app (among them UnRAR and Font Awesome): [`THIRD-PARTY-NOTICES.txt`](THIRD-PARTY-NOTICES.txt), after a change of
dependencies `pnpm notices`; a readable overview including the unRAR licence is in
[`docs/licenses.md`](docs/licenses.md).
