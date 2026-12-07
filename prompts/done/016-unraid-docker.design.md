# Design 016 – Comic Commander auf Unraid (Server-Modus im Docker-Container)

> Status: ✅ umgesetzt 07.12.2026 (Abnahme auf einem echten Unraid offen – Checkliste in `docs/unraid.md`) ·
> freigegeben 06.12.2026 (Marc: „Ja, freigeben“ – Server-Modus, optionales Passwort, nur GHCR) ·
> Branch `feat/unraid-docker` · Umfang: L
> Auftrag (Marc, 06.12.2026): „Kannst du die App so erweitern, dass sie auch auf Unraid laufen kann (vielleicht im
> Docker)?“ – mit den Unraid-Seiten [Restoring your Docker applications](https://forums.unraid.net/topic/36647-official-guide-restoring-your-docker-applications-in-a-new-image-file/)
> und [Docker FAQ](https://forums.unraid.net/topic/57181-docker-faq/). Einen eigenen Auftrag `016-….md` gibt es
> nicht; Ziel und Akzeptanzkriterien stehen deshalb hier.
> Vorlage: legacy §1 (comiccommander war ein Server mit `docker/comic-commander/docker-compose-unraid.yml`), §10.
> Braucht: 002–008, 011, 014, 015 (alle fertig). Gemeinsame Regeln: [`000-arbeitsweise.md`](../000-arbeitsweise.md).

## Ziel

Comic Commander läuft **ohne Fenster** als Dienst auf einem NAS: ein Docker-Container liefert die bekannte Oberfläche
im Browser (PC, Tablet), die Sammlung liegt auf dem Unraid-Share. Die Desktop-App bleibt, wie sie ist – beide teilen
sich denselben Rust-Kern und dasselbe Angular-Frontend.

## Zur Freigabe – die drei Punkte, bei denen Marcs Wunsch zählt

1. **E1**: echter Server-Modus (Oberfläche im Browser, deutlich mehr Arbeit, dafür das richtige Ergebnis) statt
   GUI-Container mit VNC?
2. **E10**: Für den Anfang reicht ein optionales Passwort (`CC_PASSWORD`, HTTP Basic) ohne Benutzerkonten?
3. **E13**: Image nur nach GHCR (`ghcr.io/krocon/comic-commander`, braucht keine Secrets) – oder zusätzlich nach
   Docker Hub wie die alten Images `krocon/comiccommander-*`?

Alle anderen Entscheidungen sind Empfehlungen, die ohne Einwand so umgesetzt werden.

**Antwort Marc, 06.12.2026:** freigegeben – Server-Modus, optionales Passwort, Image nur nach GHCR.

## Was die Unraid-Seiten verlangen (gelesen 06.12.2026)

- Ein Unraid-„Docker-App“ ist ein Image plus eine **XML-Vorlage** (`<Container version="2">` mit `Config`-Einträgen
  für Port, Pfade, Variablen; `WebUI` = `http://[IP]:[PORT:8080]`). Eigene Vorlagen erscheinen bei „Add Container“
  → Template unter „User defined templates“; daraus stellt Unraid Container nach einem neuen `docker.img` wieder
  her. Ablageort auf dem Stick laut Community-Anleitungen: `/boot/config/plugins/dockerMan/templates-user/` (auf
  den beiden Seiten steht der Pfad nicht – auf Marcs Server nachsehen).
- **Alles Dauerhafte gehört in ein gemapptes Verzeichnis** (`/config` → `/mnt/user/appdata/<app>`). Was die App in
  einen nicht gemappten Pfad schreibt, landet in `docker.img` und füllt es (FAQ). Bei uns heißt das: Konfiguration
  **und** Cache (Cover ≤ 2 GiB, Seiten ≤ 1 GiB, Scans) müssen unter `/config` liegen.
- Konvention: Prozess läuft als `nobody:users` = `PUID 99` / `PGID 100` (so steht es im offiziellen
  [Starter-Repo](https://github.com/unraid/unraid-community-apps-starter), `templates/example-app.xml`).
- Für den App-Store „Community Apps“: öffentliches Repo mit OSI-Lizenz, `ca_profile.xml` im Wurzelverzeichnis, eine
  XML je App unter `templates/`, `TemplateURL` auf die rohe GitHub-Adresse; Einreichen über `ca.unraid.net/submit`
  (Validate + Scan).

## Bestand

| Baustein | Befund |
|---|---|
| reine Module (`scan*`, `book/`, `cover/`, `reader/`, `pdf/`, `jobs/`, `categories`, `reading_state`, `comic_info` …) | passen unverändert – `tauri` kommt dort nicht vor |
| `commands.rs` (599 Zeilen) | enthält neben der Tauri-Schicht die **Abläufe** (Kategorien laden/speichern, Registry pflegen, Scan/Leser/Job starten, Cover/Seiten ausliefern) → ziehen in ein reines Modul `app.rs` um (E3) |
| `ScanHub` | kennt schon mehrere Abonnenten je Scan – passt für mehrere Browser |
| `ReaderService` | `MAX_SESSIONS = 4`, der **zuerst geöffnete** fliegt; ein PDF hält seine Datei im Speicher (≤ 1 GiB) → Grenze als Parameter, Verdrängen nach **Nutzung** (E11) |
| `JobHub` | ein Lauf je Art, Ereignisse an genau einen Empfänger → nach Neuladen des Tabs ist der Lauf unsichtbar → mehrere Empfänger + letzter Stand (E11) |
| `cover::Reply`, `cover::parse_path`, `reader::url` | Antworten und Pfade der Schemata `cccover`/`ccpage` passen 1:1 als HTTP-Antwort |
| `legacy_import::parse`, `paths::validate_input_path` | passen (Import aus Text statt Datei; neu: Wurzelprüfung) |
| `tauri-plugin-dialog`, `opener::open_with_default_app`, `platform/desktop.rs`, `app_menu::apply`, `toggle_fullscreen`, `quit_app` | nur Desktop → hinter Feature `desktop` (E2); im Server nicht enthalten |
| Frontend: `invoke` nur in `core/backend/call.ts`; `Channel`/`convertFileSrc`/`listen` in 5 Fassaden | Transport-Weiche an einer Stelle (E6) |
| `MenuService`, `menu-model`, `MenuBar` | natives Menü hängt an `os === 'mac'` → im Browser auf dem Mac gäbe es kein Menü; Weiche wird „macOS **und** Desktop“ (E7) |
| `GridStore.copyPath` (`navigator.clipboard`) | gibt es über `http://` ohne TLS nicht → im Web aus (E7) |
| `scripts/version.mjs`, `notices.mjs`, `ci.yml` | kennen eine Crate → um die Server-Crate erweitern (E14) |
| Vorlage `comiccommander/docker/` | 2 Container (NestJS-API mit 3 Replikas, nginx mit HTTP/2/3), Mounts `/comics0…`, Hinweis auf Nginx Proxy Manager → ein Container, ein Prozess genügt; Mount-Idee und NPM-Hinweis bleiben |

**Machbarkeit geprüft** (Wegwerf-Kopie im Scratch-Ordner, 06.12.2026): `tauri`, `tauri-plugin-dialog`,
`tauri-build`, `open` als optionale Abhängigkeiten hinter dem Default-Feature `desktop`, dazu eine Server-Crate im
Workspace. Ergebnis: Server-Crate baut **ohne** Tauri/WebKit (117 Crates, 29 s `cargo check`),
`pnpm tauri build --debug --no-bundle` baut die Desktop-App weiter wie bisher; die Tauri-CLI ändert das Manifest
nicht.

## Entscheidungen auf einen Blick

| Nr. | Frage | Entscheidung (Empfehlung) |
|---|---|---|
| E1 | Wie kommt die App nach Unraid? | **Server-Modus**: eine zweite, fensterlose Hülle um denselben Rust-Kern spricht HTTP statt Tauri-IPC; die Angular-Oberfläche läuft im Browser. Verworfen: **GUI-Container** (Desktop-App + Xvnc/noVNC, etwa auf `jlesage/baseimage-gui`) – schnell gebaut (kein Code, nur Dockerfile), aber nur ein ferngesteuerter Desktop: Software-Rendering + VNC-Bildkompression statt Originalseiten, ein gemeinsamer Bildschirm für alle, Tastatur/Touch schlecht, Image mit WebKitGTK und GTK mehrere hundert MB (geschätzt); ob die WebKitGTK-Sandbox im Container läuft, ist ungeprüft |
| E2 | Crate-Schnitt | `tauri`, `tauri-plugin-dialog`, `tauri-build`, `open` **optional** hinter Default-Feature `desktop`; neue Crate `src-tauri/server/` (`comic-commander-server`), `src-tauri/Cargo.toml` wird Workspace-Wurzel (Lockfile, `target/` und alle Pfade bleiben). Verworfen: eigener `core`-Crate (alle Module, Tests, Doku-Pfade ziehen um), zweites Binary im selben Crate (Tauri-CLI bündelt jede Binary; Server-Abhängigkeiten in der Desktop-App) |
| E3 | Gemeinsame Abläufe | neues reines Modul **`app.rs`** (`AppCore`): alles, was heute in `commands.rs` an Ablauf steckt. `commands.rs` und der Server sind nur noch dünne Hüllen darum; die Abläufe werden damit erstmals ohne Tauri testbar |
| E4 | HTTP-Stack | **`axum` 0.8 + `tokio`** (hyper 1.12, tokio 1.54, tower 0.5 stehen schon im Lockfile der Desktop-App); `tower-http` wurde nicht gebraucht (s. „Abweichungen“). Verworfen: `tiny_http` (klein und synchron, aber letztes Release 0.12.0 vom 06.10.2022 – für einen Dienst im Netz die schwächere Basis) |
| E5 | Transport | `POST /api/<command>` mit **denselben Namen und Argumenten** wie die Tauri-Commands; Ereignisse kommen als **Antwort-Strom desselben Aufrufs** (`text/event-stream`, gelesen mit `fetch`); Bilder über `GET /cover/…`, `GET /page/…` mit den Pfaden der Schemata. Verworfen: WebSocket (Rückkanal unnötig), ein Sammelstrom je Tab (Sitzungen, Wiederaufsetzen) |
| E6 | Frontend | **ein Build, eine Fassaden-Familie**: `core/backend/` wählt den Transport (`call`, `callStream`, `imageUrl`), Token `HOST` = `'desktop' \| 'web'`. `fetch` nur in `core/backend/http.ts`; `Channel` entsteht künftig in `call.ts` statt in den Fassaden |
| E7 | Was im Browser anders ist | Ordner wählen → eigene Liste (E8); Import → Datei im Browser wählen, Text an `import_legacy_text`; Vollbild → Fullscreen-API; HTML-Menüleiste auch auf dem Mac; **„Download“** (wie in der Vorlage, legacy §6) statt „Mit Standard-App öffnen“/„Im Finder zeigen“/„Pfad kopieren“; „Beenden“ entfällt |
| E8 | Ordner wählen | **Ordnerliste aus dem Backend** (`list_folders`) statt Tippen: getippte Umlaute (NFC) treffen NFD-Ordner auf Linux nicht – der Pfad muss als opaker String aus Rust kommen. Im Kategorien-Dialog eingebettet (kein zweiter Dialog), beim Erststart als Dialog |
| E9 | Wo dürfen Kategorien liegen? | nur unter den **Bibliothekswurzeln** `CC_LIBRARY_ROOTS` (Image: `/comics`); sonst neuer Fehler `outside_library`. Ohne die Variable startet der Server nur an `127.0.0.1` (fail-closed: sonst könnte jeder im Netz Archive und PDFs des ganzen Rechners lesen) |
| E10 | Schutz des Zugangs | immer: **Host-Prüfung** (gegen DNS-Rebinding), **Same-Origin-Prüfung** für `/api`, `/cover`, `/page`, `/download` (gegen fremde Webseiten), strikte CSP, Grenzen für Body/Ströme. **Passwort optional** (`CC_PASSWORD`, HTTP Basic). Kein eingebautes TLS – HTTPS und HTTP/2 über einen Reverse Proxy (Nginx Proxy Manager). Benutzerkonten: nicht in diesem Prompt |
| E11 | Mehrere Browser/Geräte | Scans: schon gelöst. Leser: Sitzungen nach Nutzung verdrängen, Grenze 8 (einstellbar), Tab schließt sein Buch beim Verlassen. Jobs: laufenden Lauf **wieder anhängen** (`attach_job`). Lesestand: eine Datei für alle (letzter gewinnt) – damit wandert der Stand nebenbei zwischen den Geräten. Ansichtszustand bleibt je Browser. Neustart des Servers → Hinweis „neu laden“ |
| E12 | Container | Multi-Stage: Node (Frontend) → Rust (Server) → **`debian:trixie-slim`**; Start als root nur für `chown /config`, dann `setpriv` auf `PUID:PGID` (99:100); `/config` (rw, mit `cache/`), `/comics` (**ro** genügt – wir schreiben nie in die Sammlung), Port 8080; `HEALTHCHECK` über die Binary selbst. Verworfen: Alpine/musl (anderer Allocator und libc als in der CI getestet), distroless (Rechte abgeben ginge nur mit eigenem `unsafe`) |
| E13 | Image, Vorlage, Repo | Image **`ghcr.io/krocon/comic-commander`** (amd64 + arm64) aus diesem Repo; Vorlage `distribution/manifests/unraid/comic-commander.xml` + Entwurf `ca_profile.xml`. **Kein zweites Repo nötig**; erst für den Eintrag in Community Apps ein kleines Vorlagen-Repo aus dem Starter (dann Kopie der Vorlage). Docker Hub: nur auf Wunsch (braucht Secrets) |
| E14 | Version, Lizenzen, CI | `version.mjs` pflegt auch die Server-Crate; `THIRD-PARTY-NOTICES.txt` (Workspace = Obermenge) liegt im Image; CI baut und testet die Server-Crate **ohne** WebKit-Pakete und baut das Image; veröffentlicht wird nur, wenn ein Release **veröffentlicht** wird, oder von Hand (Tag `edge`) |

## Verträge

### HTTP (nur Server-Hülle)

| Weg | Inhalt |
|---|---|
| `POST /api/<command>` | Argumente als JSON-Objekt (camelCase, wie bei `invoke`), Header `Content-Type: application/json` + `X-CC-Request: 1` → `200` + JSON-Ergebnis; Fehler: Status + `FsError` |
| … mit Ereignissen | `open_category`, `open_book`, `start_generate_thumbs`, `attach_job` antworten mit `text/event-stream`: zuerst `event: result` (Rückgabewert), danach `event: message` je Ereignis; `: ping` alle 15 s; `X-Accel-Buffering: no`. Schlägt der Command fehl, antwortet er wie jeder andere mit Status + `FsError`. Lässt der Lauf seinen Empfänger los, kommt `event: end` und der Strom schließt. Endet er **ohne** `end` (Verbindung weg, oder der Client kam nicht nach: > 512 wartende Ereignisse), meldet die Fassade dem Store das passende Schluss-Ereignis (`failed` bzw. `metaDone { cancelled: true }`) |
| `GET /cover/<cat>.<book>.<dim>?v=<mtime>` | wie `cccover` (A17), Status nach A22, `immutable` |
| `GET /page/<token>.<seite>.<breite>` | wie `ccpage` (A29) |
| `GET /download/<cat>.<book>` | das Buch als Anhang (`Content-Disposition` nach RFC 6266/5987), nur Bücher der Registry |
| `GET /api/health` | `{ status, version, instance }` – ohne Anmeldung, für `HEALTHCHECK` und den Neustart-Hinweis |
| `GET /…` | das Frontend aus `CC_WEB_DIR`: `index.html` `no-cache`, Dateien mit Hash im Namen `immutable`; nichts außerhalb des Ordners, keine Punkt-Dateien |

Status je Fehlercode: `unknown_*`/`not_found` 404 · `invalid_*`/`not_a_directory`/`outside_library` 400 ·
`permission_denied` 403 · `job_running` 409 · `archive_*`/`unsupported_*`/`no_image` 422 · `busy` 503 ·
`timeout` 504 · sonst 500. Unbekannter Command: 404.

Über HTTP angeboten: `get_app_info`, `default_comics_dir` (erste vorhandene Wurzel), `load_categories`,
`save_categories`, `open_category`, `cancel_scan`, `open_book`, `close_book`, `save_reading_position`,
`load_reading_state`, `start_generate_thumbs`, `pause_job`, `cancel_job`, `load_keymap_overrides` – und neu:

| Command (nur HTTP) | Parameter | Rückgabe | Fehler |
|---|---|---|---|
| `list_folders` | `path: string \| null` (`null` = Start) | `FolderListing` | `outside_library`, `not_found`, `not_a_directory`, `permission_denied` |
| `import_legacy_text` | `text` (≤ 1 MiB) | `LegacyImport` | `invalid_legacy_config` |
| `attach_job` | `kind: 'thumbs'` + Ereignisse | `string \| null` (Job-Id; `null` = läuft nichts) | – |

Nicht über HTTP: `pick_folder`, `import_legacy_config`, `open_book_external`, `reveal_book`, `toggle_fullscreen`,
`set_app_menu`, `quit_app`. Die Tauri-App bekommt die drei neuen Commands **nicht** (keine neue Fläche in der WebView).

```ts
// core/categories/categories.models.ts  ↔  Rust folders.rs
export interface FolderEntry { name: string; path: string }   // name = Anzeige, path = opak
export interface FolderListing {
  path: string;              // '' = Liste der Wurzeln (bei mehreren)
  parent: string | null;     // null = oben angekommen
  folders: FolderEntry[];    // ohne versteckte, natürliche Reihenfolge, ≤ 2000
  truncated: boolean;
}
// core/errors/fs-error.ts  ↔  error.rs
| 'outside_library'          // „The folder must be inside the library (…)“
```

### Server-Einstellungen (Umgebung)

| Variable | Standard (Image) | Bedeutung |
|---|---|---|
| `CC_CONFIG_DIR` | `/config` | `categories.json`, `reading-state.json`, `keymap.json` (Pflicht) |
| `CC_CACHE_DIR` | `<CC_CONFIG_DIR>/cache` | Cover, Seiten, Scans – auslagerbar über einen zweiten Pfad |
| `CC_LIBRARY_ROOTS` | `/comics` | Wurzeln der Sammlung (mehrere wie `PATH` getrennt), E9 |
| `CC_BIND` / `CC_PORT` | `0.0.0.0` / `8080` | ohne Container ist der Standard `127.0.0.1`; eine andere Adresse verlangt `CC_LIBRARY_ROOTS` |
| `CC_WEB_DIR` | `/app/web` | das gebaute Frontend |
| `CC_PASSWORD` | – | gesetzt → HTTP Basic (Benutzername beliebig), fester Vergleich in konstanter Zeit, 1 s Pause je Fehlversuch (keine Sperre – s. Review #4) |
| `CC_ALLOWED_HOSTS` | – | weitere Hostnamen (Reverse-Proxy-Domain), `*` schaltet die Prüfung ab |
| `CC_MAX_OPEN_BOOKS` | `8` | offene Bücher des Lesers (E11) |
| `PUID` / `PGID` / `UMASK` | `99` / `100` / `022` | nur `docker/entrypoint.sh` |

Ohne Einstellung erlaubte Hosts: IP-Adressen, `localhost`, Namen ohne Punkt (`tower`), `*.local`, `*.localhost`,
`*.lan`, `*.home`, `*.home.arpa`, `*.internal`. Alles andere: `403` mit dem Hinweis auf `CC_ALLOWED_HOSTS` (auch im Log).

## Rust

```
src-tauri/Cargo.toml          [features] default = ["desktop"]; [workspace] members = ["server"]
src-tauri/build.rs            tauri_build::build() nur mit `desktop`
src-tauri/src/app.rs          NEU  AppCore { Ordner, Kategorien, ScanHub, Registry, Cover, Leser, Lesestand, Jobs,
                                   Wurzeln }: load/save_categories, open_category, open_book, serve_cover, …
src-tauri/src/folders.rs      NEU  list_folders, Wurzelprüfung (rein, std::path)
src-tauri/src/commands.rs     dünn: AppHandle → AppCore; Dialoge, Menü, Vollbild, Beenden bleiben hier
src-tauri/src/reader/mod.rs   Grenze als Parameter, Verdrängen nach Nutzung
src-tauri/src/jobs/mod.rs     Ereignis-Verteiler je Lauf (mehrere Empfänger, letzter Stand)
src-tauri/server/             NEU  Crate comic-commander-server
  src/main.rs                 Umgebung lesen, Ordner prüfen, binden, SIGTERM/SIGINT, `--healthcheck`, `--version`
  src/config.rs               Einstellungen prüfen (rein)
  src/server.rs               Zustand, Routen, eigene Annahmeschleife (hyper: Timer, ≤ 512 Verbindungen, Stopp ≤ 2 s)
  src/api.rs                  Command-Name → AppCore (spawn_blocking), Fehler → Status
  src/events.rs               Sink → Ereignisstrom (≤ 512 wartende Ereignisse, sonst Ende; ≤ 32 Ströme, sonst 503)
  src/images.rs               /cover, /page, /download
  src/guard.rs                Host, Same-Origin, Passwort, Antwort-Header (rein + Schicht)
  src/web.rs                  statische Dateien
```

Regeln wie bisher: blockierende Arbeit nur auf `spawn_blocking`, keine Logik in der Hülle, kein Shell-Aufruf. Die
Server-Binary enthält weder „mit Standard-App öffnen“ noch den Dateimanager-Aufruf (Feature `desktop` aus).
Antwort-Header überall: `Content-Security-Policy` (`default-src 'self'; script-src 'self' 'sha256-…'; img-src 'self'
data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none';
base-uri 'self'; form-action 'self'` – die Hashes der Inline-Skripte von `index.html` rechnet der Server beim Start), `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`,
`Cross-Origin-Resource-Policy: same-origin`. Kein CORS. Body ≤ 2 MiB. Log: Start (Version, Adresse, Ordner,
Wurzeln, Passwort an/aus) und Warnungen – keine Zugriffe, keine Dateinamen.

## Frontend

```
core/backend/host.ts        HOST ('desktop' | 'web')
core/backend/call.ts        call(), callStream() – Desktop: invoke + Channel; Web: http.ts
core/backend/http.ts        einzige Stelle mit fetch(): POST, Fehler → FsError (kein Server → backend_unavailable),
                            Ereignisstrom, Instanz-Kennung des Servers
core/backend/sse.ts         Ereignisstrom zerlegen (rein; Stücke an beliebigen Bytegrenzen)
core/backend/image-url.ts   imageUrl('cover' | 'page', pfad): convertFileSrc bzw. /cover/…, /page/…
core/*/…-api.ts             je Fassade eine Klasse für beide Hüllen (`Tauri…Api` → `Backend…Api`); Unterschiede über
                            HOST: Vollbild, Import, Download, Job anhängen
features/folders/           FolderPicker: Liste (APG listbox), Pfadzeile, „Up“, „Use this folder“; Texte
features/categories/        Kategorien-Dialog und Erststart nutzen im Web den FolderPicker
features/menus/             Menümodell bekommt `host`; HTML-Menüleiste im Web immer
features/category/          Hinweis „The server was restarted – reload“ (Live-Region)
```

Tastatur: `app.quit`, `book.openExternal`, `book.reveal`, `book.copyPath` gibt es im Web nicht, `book.download`
nur dort. Kürzel, die ein Browser nicht hergibt (sicher `Mod+Q`/`Mod+W`/`Mod+T`/`Mod+N`; `Mod+1…9`, `F11` je nach
Browser), werden in Phase 4 in Chrome, Firefox und Safari durchprobiert und in der README als Tabelle festgehalten.
Erst wenn dabei eine Kernfunktion ohne Kürzel bleibt, kommt eine Zusatz-Schicht `keymap.web.json` dazu; das
Override `keymap.json` gilt weiter. (Umgesetzt: `keymap.web.json` mit `F10` für die Menüleiste; das Durchprobieren
in Chrome, Firefox und Safari steht aus, s. „Abweichungen“.)

## Container und Unraid

```
Dockerfile                    Stufen web (node:24, pnpm build) · rust (cargo build --release -p comic-commander-server)
                              · Laufzeit debian:trixie-slim; EXPOSE 8080; HEALTHCHECK
.dockerignore
docker/entrypoint.sh          root → mkdir/chown /config → exec setpriv --reuid PUID --regid PGID --clear-groups …
docker/docker-compose.yml     Beispiel ohne Unraid
distribution/manifests/unraid/comic-commander.xml   Vorlage: Port 8080, Comics → /comics (ro), Appdata → /config,
                              PUID, PGID, UMASK, Passwort (maskiert), erlaubte Hosts (advanced)
distribution/manifests/unraid/ca_profile.xml        Entwurf für das spätere Vorlagen-Repo
.github/workflows/docker.yml  Release veröffentlicht oder von Hand (`edge`): bauen (amd64 + arm64), prüfen, nach GHCR;
                              Pull Requests: nur bauen und prüfen
docker/smoke-test.sh          prüft ein gebautes Image (lokal und im Workflow)
docs/server.md, docs/unraid.md  Betrieb, Einstellungen, Sicherheit, Reverse Proxy; Unraid Schritt für Schritt
```

Mehrere Shares: weitere Pfade unterhalb von `/comics` mappen (`/comics/manga`) – dann bleibt `CC_LIBRARY_ROOTS`
unverändert. Wer den Cache nicht im Appdata-Backup will, mappt einen zweiten Pfad und setzt `CC_CACHE_DIR`.

## Tests

- **Rust `app.rs`/`folders.rs`**: Speichern vergisst die Registry geänderter Kategorien und lässt Caches laufender
  Scans; Lesestand nur für gelistete Bücher; Wurzelprüfung (innen, außen, `..`, Wurzel selbst, ohne Wurzeln);
  `list_folders` (versteckte aus, natürliche Reihenfolge, NFC- und NFD-Namen bleiben bytegenau, > 2000, kein Ordner,
  fehlende Rechte bedingt); Import aus Text (Größe); Job-Verteiler (zweiter Empfänger bekommt den letzten Stand und
  das Ende; Abbruch); Leser verdrängt das am längsten ungenutzte Buch.
- **Rust `server`** (Router mit `tower::ServiceExt::oneshot`, ohne Socket): Command hin und zurück, Fehler → Status,
  unbekannter Command, zu großer Body; Host-Prüfung (IP, `tower`, `x.local`, fremde Domain, erlaubt per Variable,
  `*`); Same-Origin (`Sec-Fetch-Site`, fremder `Origin`, fehlender Header); Passwort (401 + `WWW-Authenticate`,
  falsch, richtig, `/api/health` frei); Header auf jeder Antwort; `/cover`, `/page` (Status, Cache); `/download`
  (Umlaute/Emoji im Namen, unbekanntes Buch); Ereignisstrom (Reihenfolge, Ende, `ping`, getrennter Client stört den
  Scan nicht, Warteschlange voll); statische Dateien (`..`, Punkt-Dateien, Cache-Header). Dazu ein Test mit echtem
  Socket (`127.0.0.1:0`).
- **Frontend**: `sse.ts` (Stückgrenzen mitten im Zeichen, Kommentare), `http.ts` mit Fake-`fetch` (Fehler, 404 ohne
  JSON, abgebrochener Strom → `failed`), Transport-Weiche, `imageUrl`, Menümodell je `host` × `os`, FolderPicker
  (Tastatur, Laden/leer/Fehler), Kategorien-Dialog im Web, Vollbild über die Fullscreen-API (auch `Esc` des
  Browsers), Neustart-Hinweis, Job wieder anhängen.
- **Ende-zu-Ende**: (1) Server-Binary auf dem Mac + Browser: alle Akzeptanzkriterien mit der Test-Sammlung (Unicode,
  kaputte Archive, falsche Endung, PDF), light/dark, zwei Browser gleichzeitig. (2) Image lokal bauen und starten:
  Eigentümer der Dateien in `/config`, Sammlung `ro` und danach unverändert (Prüfsummen), Neustart behält alles,
  `HEALTHCHECK` grün, `docker stop` < 3 s. (3) **Unraid selbst kann nur Marc prüfen** – Checkliste in `docs/unraid.md`.
- **Review durch einen separaten Agenten** (Phase 6): HTTP-Fläche (`guard.rs`, `api.rs`, `web.rs`, `/download`),
  `folders.rs`, `entrypoint.sh`.

## Akzeptanzkriterien

- [x] `docker run -p 8080:8080 -v <Sammlung>:/comics:ro -v <appdata>:/config ghcr.io/krocon/comic-commander` →
      Browser zeigt die App, der Erststart bietet `/comics` an, Cover erscheinen, der Leser liest CBZ/CBR/CB7/CBT/PDF.
      (Geprüft mit dem lokal gebauten Image `comic-commander:dev`, arm64; auf GHCR liegt noch nichts.)
- [x] Im Browser geht alles, was die Desktop-App kann – außer den Punkten aus E7: Filter, Sortierung, Ansichten,
      Regal, Leser (Zoom, Drehen, Manga, Vollbild), Thumbnails im Stapel, Befehlspalette, Tastatur.
      (Vollbild nur per Unit-Test: der Browser-Bereich der Claude-App führt `requestFullscreen()` nicht aus.)
- [x] Nichts wird in die Sammlung geschrieben; Konfiguration und Cache liegen nur unter `/config` und gehören
      `PUID:PGID`; nach einem Neustart sind Kategorien, Lesestand und Cover noch da.
- [x] Zwei Geräte gleichzeitig: beide lesen; ein laufender Thumbnail-Job ist nach dem Neuladen wieder sichtbar.
      (Zwei Tabs desselben Browsers, kein zweites Gerät.)
- [x] Fremder `Host`/`Origin` wird abgewiesen; mit `CC_PASSWORD` gibt es ohne Anmeldung nur `401`; außerhalb von
      `/comics` lässt sich keine Kategorie anlegen.
- [ ] Unraid: Vorlage aus `templates-user` installierbar, der WebUI-Knopf öffnet die App (Abnahme: Marc,
      `docs/unraid.md`).
- [x] Die Desktop-App ist unverändert: `pnpm check` grün, Debug-Build startet. Statt der Stichprobe im Fenster ein
      A/B-Lauf gegen das Release 0.1.0 mit derselben Sammlung (gleicher Scan-Cache, gleiche Cover) – das Fenster
      selbst wurde nicht durchgeklickt.
- [ ] CI baut und testet die Server-Crate ohne WebKit und baut das Image; veröffentlicht wird nur mit einem Release.
      (Workflows geschrieben; sie laufen erst mit dem Push bzw. dem Pull Request zum ersten Mal.)

## Nicht in diesem Prompt

Benutzerkonten und Rollen · OPDS · PWA/Offline · Layout für Telefone (Tablet: was Grid und Leser heute können) ·
eingebautes TLS/HTTP-2 · Betrieb unter einem Unterpfad (`/comics/`) hinter dem Proxy · Eintrag in Community Apps
(nur vorbereitet) · Ordner-Überwachung.

## Risiken

- **6 Verbindungen je Host** bei HTTP/1.1: Scan- und Job-Strom belegen je eine, vier bleiben für Bilder – so viele
  Threads hat der Cover-Pool ohnehin höchstens. Mehr bringt HTTP/2 über den Reverse Proxy.
- **Speicher**: jedes offene PDF hält seine Datei (≤ 1 GiB) → Grenze 8, einstellbar.
- **`/mnt/user` ist FUSE**: Erstscan und Cover können dort langsamer sein als gemessen – auf Marcs Unraid messen.
- **GHCR** legt neue Pakete privat an: nach dem ersten Push einmal auf „public“ stellen (Marc).
- **Platte des Macs**: 31 GiB frei (06.12.2026) – Image-Builds brauchen einige GB; Docker Desktop muss für den
  lokalen Container-Test laufen.

## Abweichungen vom Entwurf

| Thema | Entwurf | Umgesetzt | Grund |
|---|---|---|---|
| HTTP-Stack (E4) | `tower-http` 0.7 für statische Dateien und Grenzen | ohne `tower-http`: `web.rs` liefert die Dateien selbst (mit `.gz`-Geschwistern aus dem Image), Grenzen in `server.rs` | weniger Abhängigkeiten; `ServeDir` hätte Punkt-Dateien und Cache-Header ohnehin eigene Schichten gebraucht |
| CSP | `default-src 'self'` genügt | zusätzlich `script-src 'self' 'sha256-…'` | Angulars Build legt ein Inline-Skript in `index.html` (kritisches CSS nachladen); ohne Hash blieb die Seite ungestylt (im Browser gefunden) |
| Private Endungen | `.local .lan .home.arpa .internal` | zusätzlich `.home`, `.localhost` | übliche Router-Domains; `.localhost` ist nach RFC 6761 immer lokal |
| Veröffentlichen des Image (E14) | bei Tag `v*` | wenn das Release **veröffentlicht** wird | ein Tag erzeugt nur einen Entwurf (012); ein Image zu einem unveröffentlichten Release wäre irreführend |
| Tastatur im Browser | Tabelle für Chrome, Firefox, Safari in der README | geprüft nur im Chromium der Claude-App (macOS), Tabelle in `docs/server.md` | andere Browser ließen sich in der Sitzung nicht steuern – steht in Marcs Checkliste |
| `keymap.web.json` | nur bei Bedarf | vorhanden: `F10` → Menüleiste | im Web steht die HTML-Menüleiste auch auf dem Mac, dessen Keymap kein `F10` hat |
| Crates der Server-Binary | 117 (Probe) | 142 | dazugekommen: axum/hyper-util, `sha2`, `base64`, `percent-encoding`, `tokio-util` |
| Ende-zu-Ende (1) „Binary auf dem Mac“ | Server-Binary direkt | fast alles gegen das Image (Docker Desktop) | das Image ist das, was ausgeliefert wird; die Binary ohne Docker ist in `docs/server.md` beschrieben, aber nur über die Tests mit echtem Socket abgedeckt |

## Messungen (07.12.2026, MacBook, Docker Desktop, arm64)

Image 157 MB · „healthy“ 2,2 s nach `docker run` · `docker stop` 0,1 s · `docker/smoke-test.sh` 11 Schritte in
etwa 3 s · Server-Binary 142 Crates (Desktop-App 263). Offen: Erstscan und Thumbnail-Lauf über `/mnt/user` (FUSE)
auf Marcs Unraid, amd64-Image.

## Beobachtungen außerhalb des Auftrags (nicht geändert)

- Dialog „Generate thumbnails“: nach dem Ende des Laufs liegt der Fokus auf `body`, `Esc` schließt den Dialog dann
  nicht (Klick auf „Close“ geht). Gibt es auch in der Desktop-App → eigener Fix mit rotem Test.
- Einmal direkt nach einem Neustart des Containers: Regal kurz „gestreift“ gezeichnet, nach dem Neuladen in Ordnung;
  nicht reproduzierbar.

## Review (Phase 6, 07.12.2026)

Separater Agent (nicht der Autor), Auftrag: HTTP-Fläche, Wurzeln, Container, Workflow, Frontend-Transport – alle
Dateien gelesen, Verdachtsfälle gegen das Image `comic-commander:dev` nachgestellt.

| # | Schwere | Befund | Ergebnis |
|---|---|---|---|
| 1 | mittel | Ein **Link auf eine Datei** in der Sammlung (`x.cbz -> /etc/passwd`) wurde gescannt und über `/download` roh ausgeliefert; geprüft war nur der Ordner der Kategorie. Nachgestellt: `/etc/passwd` und `categories.json` kamen zurück | **behoben**: `folders::LinkGuard` – der Scan listet solche Links nicht (`WalkOptions.guard`), `BookRegistry::path` gibt keinen Pfad heraus, der (auch nachträglich) hinausführt, Sidecars und Thumbnail-Job ebenso. Tests: `app::a_book_link_out_of_the_library_is_neither_listed_nor_served` (zuerst rot), `folders::the_link_guard_…`, `sidecar::only_allowed_sidecars_are_used`; Rauchtest mit `leak.cbz`. Desktop (ohne Wurzeln) unverändert: `app::without_roots_a_book_link_is_followed` |
| 2 | mittel | Jedes `attach_job` ließ einen Empfänger bis zum Job-Ende zurück; bei pausiertem Job unbegrenzt (gemessen 1,3 KB je Aufruf) | **behoben**: `Broadcast::subscribe_while` mit `Alive` – tote Empfänger gehen mit dem nächsten Ereignis oder Empfänger; `Outbox::is_open`, kein JSON mehr für tote Ströme. Tests: `jobs::broadcast_lets_dead_listeners_go`, `events::an_outbox_knows_when_nobody_reads`, Erweiterung von `app::a_running_thumbnail_job_can_be_joined` |
| 3 | niedrig | Kein Zeitlimit für Anfrage-Körper und für das Schreiben; die Grenzen (512/32/16) gelten für alle zusammen | **zum Teil behoben**: Körper eines Commands höchstens 30 s (`408`; Test `api::a_body_that_never_arrives_is_given_up`). **Offen**: hängende Downloads/Ströme und ein Anteil je Client – als Grenze in `docs/server.md` genannt, Folge-Idee |
| 4 | niedrig | Die Pause nach falschem Passwort begrenzt Durchprobieren nicht (200 parallele Versuche in 1,08 s) | **dokumentiert** (`docs/server.md`: langes Passwort, Sperren des Proxy), Wortlaut hier korrigiert; eine Sperre je Adresse ist eine Folge-Idee (hinter einem Proxy träfe sie alle) |
| 5 | Hinweis | `Sec-Fetch-Site` kommt über einfaches HTTP im Heimnetz nicht an; Cover/Seiten/Downloads schützt dort nur CORP | **dokumentiert** in `guard.rs` und `docs/server.md`; Commands bleiben durch Header + JSON geschützt |
| 6 | Hinweis | `PUID=0` lässt den Server als root laufen | **Warnung** im Log + Doku (bewusst erlaubt: manche Shares liest nur root) |
| 7 | Hinweis | Die Warteschlange eines Stroms ist nach Anzahl begrenzt, nicht nach Bytes | offen (Folge-Idee); bei 32 Strömen und sehr großen Bibliotheken einige 10 MB |
| 8 | Hinweis | `/download` liefert jede Datei mit einer Buch-Endung | **dokumentiert**: nur Comic-Ordner mappen |
| 9 | Hinweis | Fehlerantworten tragen OS-Meldungen; eine Panik käme im Wortlaut zum Client | Panik-Text **behoben** (fester Text, Test `api::a_panic_in_a_command_tells_the_client_nothing`); OS-Meldungen bleiben (das UI zeigt sie nie, der Pfad ist der des Clients) |
| 10 | Hinweis | Workflow: Checkout-Token bleibt liegen, während Skripte des Pull Requests laufen | **behoben**: `persist-credentials: false`; `packages: write` im Build-Job bleibt (Fork-PRs bekommen ohnehin nur Lesezugriff) |
| 11 | Hinweis | `chown -R` auf einen falsch gemappten Ordner; rohe Meldung bei riesiger `PUID`; Reader-Token/Instanz sind keine Geheimnisse | Doku-Hinweis, eigene Meldung für zu große Zahlen; Token bleiben, sie sind keine Zugriffsgrenze |

Geprüft und für tragfähig befunden (mit Läufen gegen das Image): Host-Liste gegen DNS-Rebinding, Commands gegen
fremde Seiten, CSP-Hash, Antwort-Header auf jeder Antwort, nur `/api/health` ohne Passwort, Wurzeln für Ordner
(`..`, `~`, Ordner-Link, alte `categories.json`), statische Dateien (`..`, kodierte Trenner, NUL), `Content-Disposition`
ohne Header-Injektion, Strom-Plätze werden frei, Rechteabgabe im Container (99:100, keine Capabilities,
`NoNewPrivs`), Unraid-Vorlage (Passwort maskiert, nicht privilegiert), Frontend ohne `innerHTML` mit Daten.

## Fortschritt

- [x] Phase 1 Design (Bestand, Machbarkeitsprobe, Unraid-Regeln gelesen) – freigegeben 06.12.2026
- [x] Phase 2a Rust: Feature `desktop`, `app.rs`, `folders.rs`, Leser/Job-Erweiterung – Desktop bleibt grün
- [x] Phase 2b Rust: Crate `server` mit Tests
- [x] Phase 3 Frontend: Transport, Web-Unterschiede, FolderPicker
- [x] Phase 4 Container (Dockerfile, Entrypoint, Vorlage, Workflow) + Ende-zu-Ende (Image im Browser)
- [x] Phase 5 Doku (`architecture.md`, `server.md`, `unraid.md`, `release.md`, README, `CLAUDE.md` §1–§4)
- [x] Phase 6 Review (separater Agent, Befunde s. o.) + Abschlussprüfung (`pnpm check`, Image neu gebaut,
      Rauchtest, Debug-Build der Desktop-App)
