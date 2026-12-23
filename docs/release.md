# Release und Distribution

> Stand: Prompt 012 (Teil: Version, Pakete, Lizenzhinweise, CI/Release-Workflows), übernommen aus
> files-and-folders-tauri (Design 017). **Tags, Veröffentlichung und Signierung nur mit Marcs ausdrücklicher
> Freigabe.** Lizenz: **MIT** (`LICENSE`, `license` in `Cargo.toml`/`package.json`, `bundle.license` in
> `tauri.conf.json`).

## Version – eine Quelle

| Datei | Version |
|---|---|
| `package.json` | **Quelle** (`"version"`) |
| `src-tauri/tauri.conf.json` | `"version": "../package.json"` – Tauri liest sie dort (App, Pakete, About) |
| `src-tauri/Cargo.toml`, `src-tauri/server/Cargo.toml`, `Cargo.lock` | Kopie, gesetzt von `scripts/version.mjs` (Desktop-App und Server-Crate, 016) |

```bash
pnpm version:set 0.2.0      # schreibt package.json, beide Cargo.toml, Cargo.lock (kein Commit, kein Tag)
pnpm version:check          # Teil von `pnpm check` und beider Workflows
```

## Ablauf eines Releases (Checkliste)

1. `main` ist grün (Workflow **CI**: Frontend + Rust auf Linux, macOS, Windows).
2. `pnpm version:set X.Y.Z`, `pnpm check`, Commit `chore: release X.Y.Z`, pushen.
3. Release Notes kommen automatisch: der Workflow ruft `pnpm release:notes` auf (Conventional Commits seit dem
   vorigen Tag, gruppiert: Breaking, Features, Fixes, Performance, Doku; `chore`/`test`/`ci` ausgeblendet; vor dem
   ersten Tag die ganze Historie) und hängt `.github/release-footer.md` an (Downloads, unsignierte Pakete,
   Rechtshinweis). Vorschau lokal: `pnpm release:notes`; steht `HEAD` auf einem Tag, beginnen die Notes beim Tag davor.
4. Tag pushen – `git tag vX.Y.Z && git push origin vX.Y.Z` – **oder** GitHub → Actions → **Release** → Run workflow.
   Der Workflow prüft, dass Tag und `package.json` übereinstimmen, baut auf drei Runnern und legt einen
   **Entwurf** an (`Comic Commander vX.Y.Z`, Versionen `0.x` als Pre-release).
5. Pakete aus dem Entwurf installieren und starten (s. „Prüfen“), Notes im Entwurf prüfen (ggf. eine Einleitung
   ergänzen), Entwurf veröffentlichen.
6. Das **Veröffentlichen** startet den Workflow **Docker**: Image für den Server (s. „Container-Image“).

Dauer: ca. 15–25 min (macOS universal ist der langsamste Runner). Ein fehlgeschlagener Runner lässt die anderen
weiterlaufen (`fail-fast: false`); erneut starten über „Re-run failed jobs“.

## Pakete je OS (`tauri.conf.json` → `bundle`)

| OS | Pakete | Einstellungen |
|---|---|---|
| macOS | `.app`, `.dmg` (universal: Apple Silicon + Intel) | `minimumSystemVersion` **12.0**, `hardenedRuntime`, DMG-Fenster 660×400 |
| Windows | `.msi` (WiX), `-setup.exe` (NSIS) | NSIS `installMode: currentUser` (keine Admin-Rechte), Englisch/Deutsch; WebView2 per Bootstrapper; feste WiX-`upgradeCode` `7f69796d-…` (**nie ändern** – sonst ersetzt ein Update die alte Version nicht) |
| Linux | `.deb`, `.rpm`, `.AppImage` | Abhängigkeiten (`libwebkit2gtk-4.1-0`, `libgtk-3-0`) ergänzt Tauri; deb-Abschnitt `graphics`; AppImage ohne GStreamer. Gebaut auf `ubuntu-22.04` (ältere glibc) |

Lokal: `pnpm tauri:build:mac` (universal, braucht `rustup target add aarch64-apple-darwin x86_64-apple-darwin`),
`pnpm tauri:build:mac:local` (nur die eigene Architektur), `pnpm tauri:build:linux`, `pnpm tauri:build:win`.

## Container-Image für den Server (016)

`.github/workflows/docker.yml` baut `ghcr.io/krocon/comic-commander` für amd64 und arm64 (je auf einem eigenen
Runner, ohne Emulation), prüft jedes Image mit `docker/smoke-test.sh` und fügt beide zu einem Manifest zusammen.

| Auslöser | Ergebnis |
|---|---|
| Release **veröffentlicht** (nicht der Entwurf) | Tags `X.Y.Z`, `X.Y`, `X`, `latest` (Pre-release: nur `X.Y.Z`) |
| Actions → **Docker** → Run workflow mit „push“ | Tag `edge` – zum Testen vor einem Release |
| Pull Request, der Image-Quellen ändert | nur bauen und prüfen, nichts veröffentlichen |

Secrets braucht es nicht (`GITHUB_TOKEN` mit `packages: write`). GHCR legt ein neues Paket **privat** an: nach dem
ersten Push einmal unter GitHub → Profil → Packages → `comic-commander` → Package settings → „Change visibility“ auf
**public** stellen und mit dem Repo verknüpfen. Im Image liegt `THIRD-PARTY-NOTICES.txt` (`/app/`). Betrieb:
[`server.md`](server.md), Unraid: [`unraid.md`](unraid.md). Docker Hub: nicht eingerichtet (016 E13).

## Lizenzhinweise

**`THIRD-PARTY-NOTICES.txt`** im Repo-Wurzelordner, erzeugt mit `pnpm notices` (`scripts/notices.mjs`, aus
files-and-folders): die Lizenztexte aller ausgelieferten Teile – Rust-Crates über normale Abhängigkeiten aller
Zielplattformen (`cargo metadata`), npm-Laufzeitpakete (u. a. GuiExpert Table), dazu fest:

- **UnRAR** (`unrar-ng-sys`, vendierte Quellen): der unRAR-Lizenztext (Entpacken erlaubt, kein Nachbau des
  RAR-Packers) – aus `vendor/unrar/license.txt` der Crate.
- **PDF** (`hayro` u. a., Apache-2.0 OR MIT; Standard-Fonts aus PDFium/Foxit, BSD) – über `cargo metadata`.
- **Font Awesome 4.5.0** (OFL 1.1 + MIT) – `scripts/notices/font-awesome.txt`.

Die Datei liegt in jedem Paket (`bundle.resources`). `pnpm check` und der Release-Workflow prüfen mit
`pnpm notices:check`, dass sie aktuell ist – **nach jeder Änderung an Abhängigkeiten `pnpm notices` ausführen**
und die Datei mit committen.

## Signierung und Notarisierung (vorbereitet, nicht eingerichtet)

Ohne Secrets baut `release.yml` **unsignierte** Pakete: macOS – Rechtsklick → Öffnen (bzw. Systemeinstellungen →
Datenschutz & Sicherheit → „Trotzdem öffnen“); Windows – SmartScreen „Weitere Informationen“ → „Trotzdem ausführen“.
Secrets unter GitHub → Settings → Secrets and variables → Actions. Dieselben Zertifikate wie bei Files and Folders
gehen auch hier (Schritt für Schritt: files-and-folders-tauri `docs/macos-signing.md`).

### macOS – Developer ID + Notarisierung

| Secret | Inhalt |
|---|---|
| `APPLE_CERTIFICATE` | `.p12` des Developer-ID-Application-Zertifikats, base64 (`base64 -i cert.p12`) |
| `APPLE_CERTIFICATE_PASSWORD` | Passwort des `.p12` |
| `APPLE_SIGNING_IDENTITY` | z. B. `Developer ID Application: … (TEAMID)` |
| `APPLE_API_ISSUER`, `APPLE_API_KEY`, `APPLE_API_PRIVATE_KEY` | empfohlen: App-Store-Connect-API-Schlüssel – Issuer-ID, Schlüssel-ID, Inhalt der `.p8` |
| `APPLE_ID`, `APPLE_PASSWORD`, `APPLE_TEAM_ID` | alternativ: Apple-ID, app-spezifisches Passwort, Team-ID |

Nur gesetzte Secrets werden an den Bundler gegeben; Tauri signiert mit Hardened Runtime und notarisiert.
Entitlements braucht die App nicht (keine Sandbox).

### Windows – Code Signing

| Secret | Inhalt |
|---|---|
| `WINDOWS_CERTIFICATE` | `.pfx`, base64 |
| `WINDOWS_CERTIFICATE_PASSWORD` | Passwort des `.pfx` |

Der Workflow importiert es und setzt `bundle.windows.certificateThumbprint`; Tauri signiert `.exe`, `.msi` und den
NSIS-Installer (SHA-256, Zeitstempel DigiCert). Schlüssel auf Hardware/HSM (heute üblich): stattdessen
`bundle.windows.signCommand` (z. B. Azure Trusted Signing) – offen.

### Linux

Keine Signatur nötig.

## Dateizuordnung (012 E1)

Die Pakete melden Comic Commander als Programm für `.cbz`, `.cbr`, `.cb7` und `.cbt` an
(`bundle.fileAssociations` in `tauri.conf.json`, Rolle „Viewer“) – nicht für `.pdf`, `.zip`, `.rar`, `.7z`: dafür
hat jedes System schon sein Programm, die App soll sich dort nicht vordrängen. „Öffnen mit Comic Commander“
(oder ein Doppelklick, wenn der Nutzer die App als Standard wählt) öffnet das Buch **direkt im Leser**:

- macOS liefert die Dateien als Ereignis (`RunEvent::Opened`, auch bei laufender App), Windows und Linux als
  Argumente des Programms (`commands::files_of_args`). Die Hülle merkt sich die Pfade, das Fenster holt sie mit
  `take_opened_books` – als Bücher mit Ids in der Pseudo-Kategorie `app::OPENED_CATEGORY`. Das Frontend nennt auch
  hier nie einen Pfad.
- **Als Standard-App festlegen** direkt in der App: über **Datei → „Als Standard-App für Comics festlegen …“**, die
  Befehlspalette oder **Einstellungen → Allgemein** (alle vier Formate zusammen oder einzeln wählbar, mit Status je
  Format). Auf macOS nutzt das `NSWorkspace` + `UTType` (`src-tauri/Info.plist` ergänzt `UTImportedTypeDeclarations`
  für Systeme ohne andere Comic-App; greift im installierten `.app`-Bundle), auf Windows HKCU-Registrierung +
  `ms-settings:defaultapps` (wenn Windows eine bestehende Zuordnung schützt), auf Linux XDG `mimeapps.list`.
- Unter Windows und Linux startet ein zweiter Aufruf ein **zweites Fenster** (kein Single-Instance-Plugin: es
  bräuchte unter Linux D-Bus als weitere Abhängigkeit). Zwei laufende Fenster schreiben beide den Lesestand –
  das zuletzt geschlossene gewinnt.
- Prüfen nach dem Bauen eines Pakets: Rechtsklick auf eine `.cbz` → „Öffnen mit“ nennt Comic Commander; das Buch
  erscheint im Leser, `Esc` führt zu den Covern. Ohne Paket: `…/comic-commander-tauri /pfad/zum/Buch.cbz`.

## Auto-Update (012 E2): später

Entschieden: **noch nicht**. `tauri-plugin-updater` verlangt signierte Update-Pakete (eigenes Schlüsselpaar,
`TAURI_SIGNING_PRIVATE_KEY` im Release-Workflow – dort auskommentiert vorbereitet) und eine `latest.json` am
Release; sinnvoll ist das erst, wenn die Pakete auch für das Betriebssystem signiert sind (Developer ID /
Windows-Zertifikat, s. oben) – sonst lädt die App Updates, die das System beim Start wieder beanstandet. Bis dahin:
neue Versionen über die Release-Seite, Homebrew/winget (`distribution/`) bzw. „Check for Updates“ in Unraid.
Schritte, wenn es so weit ist: Schlüssel mit `pnpm tauri signer generate` erzeugen und als Secret hinterlegen,
Plugin + Capability `updater:default` ergänzen, `createUpdaterArtifacts` einschalten, Endpunkt auf
`releases/latest/download/latest.json` – und die Abhängigkeit in `docs/architecture.md` begründen.

## Lizenzen

[`docs/licenses.md`](licenses.md): eigene Lizenz, fremde Bestandteile, die unRAR-Lizenz und was ein Release
enthalten muss. Die vollständigen Texte erzeugt `pnpm notices`.

## Prüfen (Akzeptanz)

| OS | Was | Stand |
|---|---|---|
| Linux | `.deb` installieren (`apt install ./…deb`), starten, About zeigt die Version; AppImage starten | im Container gebaut (s. Prompt 012) |
| macOS | `.dmg` öffnen, App nach Programme ziehen, starten (unsigniert: Rechtsklick → Öffnen) | offen – erster Lauf des Workflows |
| Windows | `-setup.exe` ohne Admin installieren, starten; `.msi` installieren/deinstallieren | offen – erster Lauf des Workflows |
| Container | `docker/smoke-test.sh <image>`; auf Unraid die Checkliste in `unraid.md` | 1.1.0 für amd64 und arm64 vom Workflow gebaut und geprüft (20.12.2026); auf Unraid 7.3.1 aus der Vorlage installiert und bis auf wenige Punkte abgenommen (23.12.2026) |
