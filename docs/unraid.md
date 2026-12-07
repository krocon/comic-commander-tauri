# Comic Commander on Unraid

**English** · [Deutsch](unraid-de.md)

> Comic Commander as a Docker container on Unraid: the collection lives on a share, you read in the browser.
> Everything about the server itself (settings, security, reverse proxy): [`server.md`](server.md).
> This has **not been accepted** on a real Unraid server yet – the checklist is at the end.

## What you need

- Unraid with the Docker service switched on (the image is built for amd64 and arm64),
- a share with the comics, e.g. `/mnt/user/Media/comics`,
- the image `ghcr.io/krocon/comic-commander` (it is published with the next release; to test before that see
  “Testing before the first release”).

## Installing (without Community Apps)

Unraid remembers every container as an XML template on the flash drive and offers your own templates under
“Add Container”. The template for Comic Commander is in the repository:
[`distribution/manifests/unraid/comic-commander.xml`](../distribution/manifests/unraid/comic-commander.xml).

1. In the Unraid terminal (or over SSH) put the template on the flash drive:

   ```bash
   wget -O /boot/config/plugins/dockerMan/templates-user/my-comic-commander.xml \
     https://raw.githubusercontent.com/krocon/comic-commander-tauri/main/distribution/manifests/unraid/comic-commander.xml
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
| Comics (path) | `/comics` | – | the share with the comics, **Read Only** is enough; map only comic folders – what lies there can be downloaded by everybody in the network |
| Appdata (path) | `/config` | `/mnt/user/appdata/comic-commander` | categories, reading positions, settings and the cache (`cache/`, up to about 3 GB) |
| Password | `CC_PASSWORD` | empty | optional; then the browser asks for it (any user name) |
| Allowed host names (advanced) | `CC_ALLOWED_HOSTS` | empty | only for a reverse proxy or names with a dot, e.g. `comics.example.com,tower.fritz.box` |
| PUID / PGID (advanced) | | `99` / `100` | user `nobody`, group `users` – as usual on Unraid |
| UMASK (advanced) | | `022` | permissions of new files in appdata |

Unraid's Docker FAQ applies here too: whatever an app writes into a folder that is not mapped ends up in
`docker.img`. Comic Commander writes only to `/config` – that is why the cache lives there as well.

## Several shares, several categories

- Mount further shares below `/comics`: “Add another Path”, container path `/comics/manga`, host path e.g.
  `/mnt/user/Media/manga`, access mode “Read Only”. Categories may only lie below `/comics`.
- In the interface: menu **Category → Manage categories… → Add → Choose…** shows the folders of the container. One
  folder per category, with its own file types (e.g. only `.pdf` for magazines), title and icon.
- The old `config.json` of the former Comic Commander server can be imported (“Import old config…”). Its paths
  (`/comics0`, `/comics1` …) must exist in the new container: either map the same container paths and set
  `CC_LIBRARY_ROOTS=/comics0:/comics1`, or choose the folders again in the dialog after the import.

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

## Testing before the first release

The image is published when a GitHub release is published ([`release.md`](release.md), German). Before that:

- **Through GitHub**: Actions → **Docker** → “Run workflow” with “push” → tag `edge`. In the template enter
  `ghcr.io/krocon/comic-commander:edge` as the repository. (Make the package “public” once after the first push.)
- **From a Mac**: build the image for amd64, transfer it as a file and load it on Unraid:

  ```bash
  docker buildx build --platform linux/amd64 -t comic-commander:test --load .
  docker save comic-commander:test | gzip > comic-commander-test.tar.gz     # copy it to a share
  # on Unraid:
  docker load < /mnt/user/…/comic-commander-test.tar.gz                     # repository: comic-commander:test
  ```

## Acceptance on Unraid (open)

- [ ] The template appears under “Add Container” → Template; all fields are there, “Comics” is required.
- [ ] The container starts, status “healthy”, the WebUI button opens the interface.
- [ ] The first start offers `/comics`; covers appear; CBZ, CBR and PDF can be read.
- [ ] `appdata/comic-commander/` holds `categories.json` and `cache/`, owner `nobody:users`; nothing new appeared in
      the share with the comics.
- [ ] A second device (tablet) reads at the same time; the reading position from the PC is visible there.
- [ ] “Generate thumbnails…” over the whole collection: note the time, reload the page – the job is there again.
- [ ] Update of the container: categories and reading positions stay; the open page reports the restart.
- [ ] First scan of the real collection over `/mnt/user/…` (FUSE): note the time (`docs/architecture.md`,
      “Messungen”).
- [ ] Keyboard shortcuts in the browser you use (`server.md`, section on the keyboard).

## Community Apps (later)

For an entry in Unraid's app store, Unraid asks for a public template repository with an OSI licence, a
`ca_profile.xml` in its root and one XML per app under `templates/`
([starter](https://github.com/unraid/unraid-community-apps-starter),
[submitting](https://ca.unraid.net/submit/help)). Both are prepared under `distribution/manifests/unraid/`:
`comic-commander.xml` and the draft `ca_profile.xml`. Steps: create a repository from the starter (e.g.
`krocon/unraid-templates`), copy both files into it, set `TemplateURL` in the template to the new address, run
“Validate” and “Scan” on `ca.unraid.net/submit` and submit. A second repository is needed only for that – running
the container works without it.
