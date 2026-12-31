# Comic Commander on Unraid

**English** · [Deutsch](unraid-de.md)

Unraid® is a registered trademark of Lime Technology, Inc. This application is not affiliated with, endorsed, or sponsored by Lime Technology, Inc.

> Comic Commander as a Docker container on Unraid: the collection lives on a share, you read in the browser.
> Everything about the server itself (settings, security, reverse proxy): [`server.md`](server.md).
> This has **not been fully accepted** on a real Unraid server yet – the checklist at the end shows what is open.

## What you need

- Unraid with the Docker service switched on (the image is built for amd64 and arm64),
- a share with the comics, e.g. `/mnt/user/Media/comics`,
- the image `ghcr.io/krocon/comic-commander` – public, published with every release, no login needed.

## Installing (without Community Apps)

Unraid remembers every container as an XML template on the flash drive and offers your own templates under
“Add Container”. The template for Comic Commander is in the template repository `krocon/unraid-templates`:
[`templates/comic-commander.xml`](https://github.com/krocon/unraid-templates/blob/main/templates/comic-commander.xml).

1. In the Unraid terminal (or over SSH) put the template on the flash drive:

   ```bash
   wget -O /boot/config/plugins/dockerMan/templates-user/my-comic-commander.xml \
     https://raw.githubusercontent.com/krocon/unraid-templates/main/templates/comic-commander.xml
   ```

2. Docker tab → **Add Container** → in the **Template** field at the top choose `comic-commander` among your own
   templates (“User templates”).
3. Fill in the fields (table below) – only **Comics** is required: the share with the collection.
4. **Apply**. Unraid pulls the image and starts the container.
5. In the Docker tab click the icon → **WebUI**. The first start offers `/comics` as a category.

The place of the templates (`templates-user`) is the one the community guides name; if yours is elsewhere,
`ls /boot/config/plugins/dockerMan/` shows the right folder. It also works without the template: “Add Container”,
repository `ghcr.io/krocon/comic-commander:latest`, and the entries of the table added by hand.

### Fields of the template

| Field | In the container | Default | Meaning |
|---|---|---|---|
| WebUI (port) | `8080` | `8080` | port of the interface; on a conflict change only the host port |
| Comics (path) | `/comics` | – | the share with the comics, **Read Only** is enough – “Read/Write” only for a duplicates or an import folder; map only comic folders – what lies there can be downloaded by everybody in the network |
| Appdata (path) | `/config` | `/mnt/user/appdata/comic-commander` | categories, reading positions, settings and the cache (`cache/`, up to about 3 GB) |
| Password | `CC_PASSWORD` | empty | optional; then the browser asks for it (any user name) |
| Duplicates folder (advanced) | `CC_DUPLICATES_MOVE_DIR` | empty | optional; the server may then move spare copies there, see [below](#cleaning-up-duplicates) |
| – | `CC_IMPORT_DIR` | – | optional; a folder for new comics that the server files into the collection, see [below](#importing-new-comics). The template has no field for it yet: add a **Variable** |
| Allowed host names (advanced) | `CC_ALLOWED_HOSTS` | empty | only for a reverse proxy or names with a dot, e.g. `comics.example.com,tower.fritz.box` |
| PUID / PGID (advanced) | | `99` / `100` | user `nobody`, group `users` – as usual on Unraid |
| UMASK (advanced) | | `022` | permissions of new files in appdata |

Unraid's Docker FAQ applies here too: whatever an app writes into a folder that is not mapped ends up in
`docker.img`. Comic Commander writes only to `/config` (and into the collection, if you set a duplicates or an import folder) – that is why the cache lives there as well.

## Several shares, several categories

- Mount further shares below `/comics`: “Add another Path”, container path `/comics/manga`, host path e.g.
  `/mnt/user/Media/manga`, access mode “Read Only”. Categories may only lie below `/comics`.
- In the interface: menu **Category → Manage categories… → Add → Choose…** shows the folders of the container. One
  folder per category, with its own file types (e.g. only `.pdf` for magazines), title and icon.
- The old `config.json` of the former Comic Commander server can be imported (“Import old config…”). Its paths
  (`/comics0`, `/comics1` …) must exist in the new container: either map the same container paths and set
  `CC_LIBRARY_ROOTS=/comics0:/comics1`, or choose the folders again in the dialog after the import.

## Cleaning up duplicates

**The short way: one click in the browser.** Set it up once:

1. Create an empty folder for the copies **beside** your comics, e.g. `/mnt/user/Media/comics/_Duplicates` next to
   `/mnt/user/Media/comics/english`. PUID/PGID (`99`/`100`) needs the right to write in both.
2. In the container settings map **Comics** to the folder that holds both (`/mnt/user/Media/comics`) and switch it to
   “Read/Write”. Set a **Password**. Enter `/comics/_Duplicates` as **Duplicates folder** (under “Show more
   settings …”; a container installed before 27 December 2026 may not have the field: add a **Variable** with the key
   `CC_DUPLICATES_MOVE_DIR`).
3. Did you map only `english` before? Then choose the folder of the category again in the app: `/comics/english`.
   Reading positions belong to the path of a book and start anew.

From then on: **File → Find duplicates… → Search → Show … groups → Clean up … copies**. Do not map the folder for the
copies as a path of its own: that counts as another drive, and the server only renames, it never copies. It moves only
copies that are certain (the same file, or the same pages throughout) and never deletes a book of the collection – you
empty the folder.

**With a read-only collection** the way is a script: “Export script…”, “Replace the beginning of the paths” from
`/comics` to the host path, e.g. `/mnt/user/Media/comics`; folder for the copies e.g.
`/mnt/user/Media/comics/_Duplicates`. “Store on the server” (only with a **Password**, else “Download”) puts it into
`/mnt/user/appdata/comic-commander/exports/`; run it in the Unraid terminal with `sh <file>`.

Both ways are explained in [`server.md`](server.md#cleaning-up-duplicates).

Neither way has been tried on a real Unraid server yet. Where the file system of the user shares (shfs) does not know
renaming without replacing, the server links the file under the new name first, or looks whether the name is free and
then renames.

## Importing new comics

Set it up once, on top of the steps 1 to 3 above (one folder that holds everything, “Read/Write”, a **Password**):

1. Create a folder for new comics beside the others, e.g. `/mnt/user/Media/comics/_Imports`. PUID/PGID (`99`/`100`) needs
   the right to write in it – and in the whole collection, since books move into it.
2. Add a **Variable** to the container: key `CC_IMPORT_DIR`, value `/comics/_Imports`.
3. The category should be the folder above both, e.g. `/comics`.

**The container does not start** and its log says

- `CC_IMPORT_DIR (/comics/_Imports): Read-only file system (os error 30)`: the path **Comics** is still mapped “Read
  Only” (the default of the template). Edit the container, click “Edit” at the path, set Access Mode to “Read/Write”.
  The permissions of the folder have nothing to do with it.
- `… Permission denied (os error 13)`: PUID/PGID may not write there, see step 1.

From then on: copy comics into `_Imports`, then **File → Import new comics…** in the browser. A plan shows where each
book goes and which ones you already have; nothing changes before “Carry out”. Whatever lies in `_Imports/<folder>/`
goes to the top folder of that name. The same menu has “Group loose comics…” (also puts folders of one series together),
“Regroup comics…” (the folders of the series in another order) – both remove empty folders and can be undone – and
“Remove empty folders…”. The rules are in
[`server.md`](server.md#importing-and-filing-books).

**Regrouping a folder that lies on several disks**: a user share shows one folder where each disk holds a part of it.
Renaming is up to Unraid's file system (shfs) then. The server never copies: if shfs refuses, the folder stays and is
named at the end; if a part stays behind, the dialog says so. In a container with two disks joined by mergerfs both ways worked where the file system creates
the new place on every disk; the real shfs has not been tried. So try it with one folder first (switch off “All”, then
choose one) and look at both places – afterwards “Undo…” brings it back.

This has not been tried on a real Unraid server yet.

## Reaching it

- In the home network: `http://<IP>:8080` or `http://tower:8080` – both work without any setting, so does
  `tower.local`. A name with a dot like `tower.fritz.box` must be listed in **Allowed host names**, otherwise the
  server answers with `403` and names the missing name (also in the container log).
- From outside only through a reverse proxy with HTTPS (Nginx Proxy Manager, SWAG): the steps are in
  [`server.md`](server.md#access-and-security). Then set a **Password**.

## Updates and backup

- **Update**: Docker tab → “Check for Updates” → “apply update”. Categories, reading positions and the cache stay in
  appdata. Pages that are open in a browser show “The server was started again” after the update – reload them.
- **Backup**: `appdata/comic-commander/` holds everything; `cache/` is dispensable (it is made again) and can be left
  out of the backup.
- **A new `docker.img`**: create the container again with “Add Container” → template “comic-commander” (under
  “User templates”) – the template on the flash drive still knows every field.

## When something does not work

| What you see | Cause and remedy |
|---|---|
| The WebUI shows `Comic Commander does not answer to the host name …` | a name with a dot or the domain of a proxy: add it to “Allowed host names” |
| The container stops at once, log: `the config folder /config cannot be written` | appdata belongs to another user: check PUID/PGID or adjust the folder with `chown -R 99:100` |
| The first start offers no folder, log: `/comics is not there – is the folder mapped?` | the path “Comics” is missing |
| Category: “The folder must be inside the library of the server.” | the folder is not below `/comics` – map the share below it |
| Covers appear slowly | the first pass: covers are made and then served from `cache/`; “Generate thumbnails…” makes all of them in advance |
| Umlauts in folder names | always choose folders with “Choose…” instead of typing (macOS writes names to the share in another Unicode form) |

The log of the container: Docker tab → icon → **Logs**. At the start it says what the server uses (folders,
password on/off, allowed names); requests and file names are not logged.

## Testing a build before a release

`latest` and the version tags are published together with a GitHub release ([`release.md`](release.md), German). To
try something newer:

- **Through GitHub**: Actions → **Docker** → “Run workflow” with “push” → tag `edge`. In the container enter
  `ghcr.io/krocon/comic-commander:edge` as the repository, and `:latest` again afterwards.
- **An image of your own, from a Mac**: build it for amd64, transfer it as a file and load it on Unraid:

  ```bash
  docker buildx build --platform linux/amd64 -t comic-commander:test --load .
  docker save comic-commander:test | gzip > comic-commander-test.tar.gz     # copy it to a share
  # on Unraid:
  docker load < /mnt/user/…/comic-commander-test.tar.gz                     # repository: comic-commander:test
  ```

## Acceptance on Unraid (partly open)

As of 23 December 2026: Unraid 7.3.1, image 1.1.0 (`latest`), once with a container created by hand and once installed
from the template; a share with 48 books mapped to `/comics` read-only.

- [x] The template appears under “Add Container” → Template; all fields are there, “Comics” is required.
- [x] The container starts, status “healthy” (after 13 s at most), the **WebUI** button opens the interface.
- [x] The first start offers `/comics`; covers appear; CBR can be read.
- [ ] CBZ and PDF can be read (the collection has none).
- [x] `appdata/comic-commander/` holds `categories.json` and `cache/`, owner `nobody:users`; nothing can be written to
      the share with the comics (mapped read-only).
- [ ] A second device (tablet) reads at the same time; the reading position from the PC is visible there.
- [x] “Generate thumbnails…” over the whole collection: 24 missing covers in about 1.1 s; after reloading the page the
      job is there again.
- [x] Restart of the container: categories and reading positions stay.
- [ ] Update of the container: categories and reading positions stay; the open page reports the restart.
- [x] First scan over `/mnt/user/…` (FUSE): 48 books in about 0.1 s.
- [ ] First scan and thumbnails of a large collection: note the time (`docs/architecture.md`, “Messungen”).
- [x] Keyboard shortcuts in Chrome 159 (macOS): arrows and `Enter` in the grid, `n`, `1`, `2`, `3`, `+` and `Esc` in the
      reader.

Since design 018, not tried yet:

- [ ] “Export script…”, stored on the server, run in the Unraid terminal: copies and cover images lie in the folder.
- [ ] `CC_DUPLICATES_MOVE_DIR` with a writable share: copies move, the next search does not find them; with a read-only
      share the container stops with a reason in the log.

Since design 021, not tried yet:

- [ ] `CC_IMPORT_DIR`: a new volume lands in the folder of its series, a copy goes, a better scan replaces the old one;
      time for a large collection noted. Files copied over SMB by another user can be moved (rights!).

Since design 022, not tried yet:

- [ ] “Regroup comics…” with one folder whose files lie on several disks (`ls -d /mnt/disk*/Media/comics/…` shows it): after
      the run every disk has it at the new place and none at the old one; “Undo…” brings it back.
- [ ] The same for a whole top folder: time noted; the reading position and the cover of one of the books are still there.

Since design 023, not tried yet:

- [ ] “Group loose comics…” with two folders of one series on different disks: after the run all books are in one folder
      and the other one is gone on every disk; “Undo…” brings them back; time noted for a large collection.

## Community Apps

Comic Commander is in Unraid's app store since December 2026: search for `comic-commander` under **Apps**. Installing it
by hand as described above gives the same container.

The template lives only in the repository [`krocon/unraid-templates`](https://github.com/krocon/unraid-templates), with
`ca_profile.xml` in its root and the template under `templates/`. Changes are made there; Community Apps reads the
repository again by itself, a new submission is not needed ([help](https://ca.unraid.net/submit/help)).
