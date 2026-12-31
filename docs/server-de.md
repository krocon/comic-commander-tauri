# Server-Modus – Comic Commander ohne Fenster

[English](server.md) · **Deutsch**

> Für ein NAS oder einen Heimserver (Docker, Unraid): Comic Commander läuft als Dienst, die Oberfläche öffnet man im
> Browser. Design: `prompts/done/016-unraid-docker.design.md`.
> Unraid Schritt für Schritt: [`unraid-de.md`](unraid-de.md).

## Überblick

Derselbe Rust-Kern wie in der Desktop-App, dasselbe Angular-Frontend – nur der Weg dazwischen ist HTTP statt
Tauri-IPC. Ein Container, ein Prozess, kein WebKit.

```
Browser (PC, Tablet)                               Container ghcr.io/krocon/comic-commander
┌───────────────────────────┐   HTTP :8080        ┌──────────────────────────────────────────────┐
│ Angular-Frontend          │ ──────────────────▶ │ comic-commander-server (Rust, axum)          │
│  POST api/<command>       │  JSON, Ereignisse   │  guard   Host · Herkunft · Passwort          │
│  <img src="cover/…">      │  als Antwort-Strom  │  api     Commands → AppCore (cc_lib)         │
│  <img src="page/…">       │ ◀────────────────── │  images  Cover, Seiten, Download             │
└───────────────────────────┘                     │  web     das gebaute Frontend                │
                                                  └──────┬───────────────────────┬───────────────┘
                                             /config (rw)│                       │/comics (ro)
                                   categories.json, reading-state.json,     die Sammlung –
                                   settings.json, cache/ (Cover, Seiten)    nie beschrieben
```

## Schnellstart

```bash
docker run -d --name comic-commander -p 8080:8080 \
  -e PUID=1000 -e PGID=1000 \
  -v /pfad/zu/comics:/comics:ro \
  -v /pfad/zu/appdata:/config \
  ghcr.io/krocon/comic-commander:latest
```

Dann `http://<server>:8080` öffnen: Der erste Start bietet `/comics` als Kategorie an. Mit Compose:
[`docker/docker-compose.yml`](../docker/docker-compose.yml).

Selbst bauen und prüfen (im Repo):

```bash
docker build -t comic-commander:dev .
docker/smoke-test.sh comic-commander:dev      # Start, Scan, Cover, Zugangsschutz, Neustart, Stopp
```

## Ordner

| Im Container | Inhalt | Zugriff |
|---|---|---|
| `/comics` | die Sammlung; weitere Shares **darunter** mappen (`/comics/manga`) | nur lesend genügt – hineingeschrieben wird nur, wenn du das [Verschieben von Duplikaten](#duplikate-aufräumen) oder den [Import](#importieren-und-einsortieren) einschaltest |
| `/config` | `categories.json`, `reading-state.json`, `settings.json`, optional `keymap.json` | schreibend; **mappen**, sonst ist alles mit dem Container weg |
| `/config/cache` | Cover (≤ 2 GiB), entpackte Seiten (≤ 1 GiB), Scan-Ergebnisse | darf jederzeit gelöscht werden; auslagern mit eigenem Pfad + `CC_CACHE_DIR` |

Der Container startet als root nur, um `/config` dem Benutzer `PUID:PGID` zu übergeben (Docker legt gemappte Ordner
als root an), und gibt die Rechte dann endgültig ab (`setpriv`, keine neuen Privilegien). Mit `--user` gestartet
läuft der Server direkt als dieser Benutzer – dann muss `/config` ihm schon gehören. Drei Hinweise:

- Gehört der Ordner hinter `CC_CONFIG_DIR` bzw. `CC_CACHE_DIR` jemand anderem, übergibt ihn der Start **mit allem
  darin** an `PUID:PGID` (`chown -R`). Dort also nur einen eigenen Ordner mappen, nie einen mit anderen Daten.
- `PUID=0` ist möglich, dann läuft der Server aber als root und gibt nichts ab (das Log warnt). Besser den
  Besitzer der Comics eintragen.
- Config- und Cache-Ordner dürfen nicht in der Bibliothek liegen (und umgekehrt) – der Server räumt in seinen
  eigenen Ordnern auf; bei einer Überschneidung mit der Bibliothek startet er nicht.

## Einstellungen (Umgebungsvariablen)

| Variable | Standard im Image | Bedeutung |
|---|---|---|
| `PUID` / `PGID` | `99` / `100` | Benutzer und Gruppe des Servers (Unraid: `nobody:users`; Desktop-Linux meist `1000`/`1000`) |
| `UMASK` | `022` | Rechte neuer Dateien in `/config` |
| `CC_PASSWORD` | – | gesetzt → der Browser fragt nach einem Passwort (HTTP Basic, Benutzername beliebig) |
| `CC_ALLOWED_HOSTS` | – | weitere Hostnamen, unter denen der Server antwortet (Komma-getrennt), z. B. die Domain des Reverse Proxy oder `tower.fritz.box`; `*` schaltet die Prüfung ab |
| `CC_LIBRARY_ROOTS` | `/comics` | Ordner, in denen Kategorien liegen dürfen (mehrere wie `PATH` mit `:` getrennt) |
| `CC_CONFIG_DIR` | `/config` | Konfiguration (Pflicht) |
| `CC_CACHE_DIR` | `/config/cache` | Cache |
| `CC_PORT` / `CC_BIND` | `8080` / `0.0.0.0` | Port und Adresse im Container (den Host-Port legt das Port-Mapping fest) |
| `CC_MAX_OPEN_BOOKS` | `8` | Bücher, die der Leser gleichzeitig offen hält (1–64); ein offenes PDF liegt ganz im Speicher |
| `CC_DUPLICATES_MOVE_DIR` | – | gesetzt → Browser dürfen Duplikate in diesen Ordner verschieben ([unten](#duplikate-aufräumen)); braucht `CC_PASSWORD` und eine beschreibbare Sammlung |
| `CC_IMPORT_DIR` | – | gesetzt → Browser dürfen neue Bücher aus diesem Ordner in die Sammlung einsortieren, lose gruppieren und leere Ordner löschen ([unten](#importieren-und-einsortieren)); braucht `CC_PASSWORD` und eine beschreibbare Sammlung |
| `CC_WEB_DIR` | `/app/web` | das gebaute Frontend |

Falsche Werte beenden den Start mit einer Meldung im Log (`docker logs comic-commander`).

## Zugang und Sicherheit

Der Server ist für das **eigene Netz** gedacht: ohne `CC_PASSWORD` darf jeder, der ihn erreicht, lesen, Kategorien
ändern und Jobs starten – und jede Datei unter `/comics` herunterladen, die eine der Endungen einer Kategorie
hat (auch `.zip`, `.pdf`, `.rar`, wenn man sie einträgt). **Nur Ordner mit Comics mappen**, keine Shares, in denen
auch Backups oder private PDFs liegen. Immer aktiv sind:

- **Hostnamen-Prüfung** (gegen DNS-Rebinding): Der Server antwortet nur auf IP-Adressen, `localhost`, Namen ohne
  Punkt (`tower`), `*.local`, `*.lan`, `*.home`, `*.home.arpa`, `*.internal` und die Namen aus `CC_ALLOWED_HOSTS`.
  Sonst: `403` mit dem Hinweis, welcher Name fehlt – dieselbe Zeile steht im Log.
- **Herkunfts-Prüfung**: Commands nimmt der Server nur von den eigenen Seiten an (eigener Header und JSON, dazu
  `Origin` und `Sec-Fetch-Site`). Cover, Seiten und Downloads kann eine fremde Webseite nicht lesen oder einbetten:
  jede Antwort trägt `Cross-Origin-Resource-Policy: same-origin`, über HTTPS und `localhost` weist der Server solche
  Anfragen zusätzlich selbst ab (`Sec-Fetch-Site` schicken Browser über einfaches HTTP nicht mit).
- **Bibliothekswurzeln**: Kategorien nur unter `/comics`. Auch ein Link in der Sammlung führt nicht hinaus: Ordner-Links
  folgt der Scan nie, und ein Link auf eine Datei außerhalb wird weder gelistet noch ausgeliefert.
- Strikte Content-Security-Policy, kein CORS, Grenzen für Anfragen (2 MiB), Ereignisströme (32) und Downloads (16).
- Bücher sind feindliche Eingaben – dieselben Grenzen wie in der Desktop-App (Einträge, Größen, Pixel, Zeit).
- Der Server **ändert nie ein Buch**, und ab Werk schreibt er nie in die Bibliothek. Zwei Variablen erlauben ihm, Bücher
  zu verschieben: `CC_DUPLICATES_MOVE_DIR` und `CC_IMPORT_DIR`. Löschen darf er ein Buch nur in einem Fall: ein neues
  Exemplar im Import-Ordner, das die Bibliothek schon hat, unmittelbar davor noch einmal verglichen.

**Passwort**: `CC_PASSWORD` schützt alles außer `GET /api/health`. HTTP Basic überträgt das Passwort bei jeder
Anfrage – außerhalb des eigenen Netzes nur hinter HTTPS. Ein falsches Passwort wird eine Sekunde verzögert
beantwortet, das **bremst Durchprobieren aber kaum** (viele Versuche gleichzeitig, keine Sperre): ein langes,
zufälliges Passwort wählen, und von außen zusätzlich die Access List bzw. Sperren des Reverse Proxy nutzen.

**Kein Schutz gegen Überlastung**: Die Grenzen (512 Verbindungen, 32 Ereignisströme, 16 Downloads) gelten für alle
zusammen. Wer den Server erreicht, kann sie mit hängenden Verbindungen belegen, bis er sie wieder schließt – ein
Grund mehr, ihn nur im eigenen Netz oder hinter einem Proxy zu betreiben.

**HTTPS und Zugriff von außen**: Der Server spricht kein TLS. Davor gehört ein Reverse Proxy, z. B. Nginx Proxy
Manager auf Unraid:

1. Proxy Host anlegen: Domain `comics.example.com`, Scheme `http`, Forward Host = IP des Servers, Port `8080`.
2. Reiter SSL: Zertifikat anfordern, „Force SSL“ und „HTTP/2 Support“ einschalten.
3. Am Container `CC_ALLOWED_HOSTS=comics.example.com` setzen – und `CC_PASSWORD` oder eine Access List des Proxy.

Der Proxy muss den `Host`-Header durchreichen (bei NPM Standard). Antworten werden nicht gepuffert
(`X-Accel-Buffering: no`), Ereignisströme laufen ohne weitere Einstellung. Betrieb unter einem Unterpfad
(`https://example.com/comics/`) wird nicht unterstützt.

## Im Browser anders als in der Desktop-App

| Desktop | Browser |
|---|---|
| Ordner wählen im Dialog des Systems | Liste der Ordner des Servers im Kategorien-Dialog („Choose…“), nur unter `/comics` |
| alte `config.json` importieren: Dateidialog des Systems | Datei im Browser wählen; ihre Pfade müssen im Container stimmen |
| „Mit Standard-App öffnen“, „Im Finder zeigen“, „Pfad kopieren“ | **Download** (Buchmenü, Menü „File“, Befehlspalette) |
| natives Menü auf macOS | Menüleiste im Fenster auf jedem System (`F10`) |
| Vollbild des Fensters | Vollbild des Browsers (`F11`, `⌘ + Ctrl + F`, Knopf im Leser); `Esc` beendet es |
| „Beenden“ | entfällt |
| Ansichtszustand je Kategorie | im Browser gespeichert – je Gerät eigen |
| Lesestand | auf dem Server – auf allen Geräten gleich |
| Duplikate: überzählige Exemplare in den Papierkorb | vom Server **nie gelöscht**; dafür ein Skript zum Selbst-Ausführen oder – wenn du es erlaubst – Verschieben in einen Dubletten-Ordner ([unten](#duplikate-aufräumen)) |
| „Öffnen mit Comic Commander“ | nur Desktop-App |

**Einstellungen** (`Ctrl/⌘ + ,`): Sprache, Farbschema, Raster und Leser gehören zum **Gerät** und bleiben in dessen
Browser; Cache-Grenzen, alte Thumbnails neben den Büchern nutzen, Threads und „Thumbnails nach dem Scan“ gehören zum
**Server** (`settings.json` unter `/config`) und gelten für alle. „Threads“ ist die Zahl der Cover, die der Lauf für
Thumbnails gleichzeitig erzeugt: 0 wählt eine passende, höchstens 4; bis zu 16 sind auf einem schnellen Prozessor mit SSD
schneller, brauchen mehr Speicher (bei 16 etwa 600 MB) und können auf einer einzelnen Festplatte langsamer sein. Export lädt eine Datei herunter, Import liest eine
gewählte Datei. Die Einstellung „neue Cover neben die Bücher schreiben“ gibt es im Browser nicht.

**Tastatur**: Die Kürzel der App gelten auch im Browser. Geprüft im Chromium der Claude-App (macOS): `⌘ + R`
(neu scannen statt neu laden), `⌘ + F` (Filter), `⌘ + Plus/Minus` (Cover-Größe), `⌘ + Shift + B`, `⌘ + Shift + P`,
Pfeile, `Enter`, `Esc`, Buchstaben im Leser. Was ein Browser für sich behält, kommt nie bei der Seite an – sicher
`Ctrl/⌘ + W`, `T`, `N`, `Q`; je nach Browser auch `Ctrl/⌘ + 1…9`, `Ctrl/⌘ + ,` und `F11` (alles steht auch in der
Menüleiste und der Befehlspalette). In Chrome 159 (macOS) gehen Pfeile, `Enter`, `Esc` und im
Leser `n`, `1`, `2`, `3`, `+`; die Kombinationen mit `⌘` sind dort nicht probiert, Firefox und Safari noch gar nicht. Eigene Kürzel: `keymap.json` in
`/config` (wie in der Desktop-App, gilt für alle Geräte).

## Mehrere Geräte

- Mehrere Browser können gleichzeitig lesen; ein Scan läuft je Ordner nur einmal, weitere Öffner hängen sich an.
- Ein **Thumbnail-Job** läuft auf dem Server weiter, wenn der Tab zu ist; jedes Gerät, das die Seite öffnet, zeigt
  ihn an und kann pausieren oder abbrechen. An eine laufende Duplikatsuche hängt man sich genauso an.
  Endet sie, während keine Seite offen ist, behält der Server das Ergebnis: Seite wieder öffnen, und sobald der Ordner
  eingelesen ist, steht in der Leiste „Duplikate: … Gruppen“. Er behält nur die letzte Suche und nur bis zum Neustart.
- Wird der Server neu gestartet (Update des Containers), kennt er die offenen Bücher der alten Seiten nicht mehr:
  offene Seiten zeigen „The server was started again“ mit einem Knopf zum Neuladen.

## Duplikate aufräumen

Der Server löscht nie ein Buch der Sammlung. Kopien wirst du auf zwei Wegen los:

**Ein Skript, das du selbst ausführst** – geht auch mit einer nur lesbar eingehängten Sammlung. In der
Duplikat-Ansicht „Skript exportieren …“ wählen (unter „Mehr …“, wenn der Server verschieben darf), den Ordner für die Exemplare eintragen und „Anfang der Pfade ersetzen“
einschalten: Im Container heißt die Sammlung `/comics`, auf dem Host zum Beispiel `/mnt/user/Media/comics`. Der Dialog
zeigt die ersten Schritte und merkt sich die Pfade fürs nächste Mal (je Kategorie, in diesem Browser). „Herunterladen“ speichert die Datei auf deinem Rechner. Mit `CC_PASSWORD` gibt es auch
„Auf dem Server ablegen“: Das schreibt sie nach `/config/exports/` (höchstens 50 Dateien und 256 MB; aufräumen musst
du dort selbst). Lies sie und führe sie
dann auf dem Host mit `sh <Datei>` aus. Das Skript prüft jede Datei noch einmal; ein zweiter Lauf schadet nicht. Der
Comic Commander führt nie ein Skript aus.

**Den Server verschieben lassen** – ein Klick („… Exemplare aufräumen“) und eine Rückfrage, ab Werk aus. Der Container braucht dann
- `CC_DUPLICATES_MOVE_DIR`, z. B. `/comics/_Dubletten` – ein Ordner, den es gibt und der beim ersten Start leer ist,
- `CC_PASSWORD` – ohne startet der Server nicht,
- die Sammlung **beschreibbar** eingehängt (ohne `:ro`).

Der Ordner muss **in derselben Einhängung** liegen wie die Comics: Zwei eingehängte Ordner gelten als zwei Laufwerke,
auch wenn sie auf derselben Platte liegen, und Dateien werden nur umbenannt, nie kopiert („Der Dubletten-Ordner liegt
auf einem anderen Laufwerk“). Der Server kennzeichnet den Ordner mit einer Datei `.cc-duplicates`; Scans lassen einen
so gekennzeichneten Ordner aus. Verschoben werden nur Exemplare mit denselben Bytes oder durchgehend denselben Seiten;
ihr Pfad unterhalb der Kategorie bleibt erhalten, keine Datei wird ersetzt, und geleert wird der Ordner nur von dir.
Der Browser kann keinen anderen Ordner wählen. Im Log steht je Lauf eine Zeile mit Zahl und Größe der Bücher, ohne
Namen. Jeder, der das Passwort kennt, kann auf diesem Weg Kopien verschieben. Ordner, die dabei leer werden, verschwinden.

## Importieren und Einsortieren

Neue Comics in einen Ordner kopieren, einen Knopf drücken, und der Server schlägt für jedes einen Platz vor. Ab Werk
aus; der Container braucht

- `CC_IMPORT_DIR`, z. B. `/comics/_Imports` – ein Ordner, den es gibt. Beim ersten Start muss er leer sein oder „import“
  im Namen tragen: Der Server kennzeichnet ihn mit einer Datei `.cc-imports`, und Scans lassen einen so gekennzeichneten
  Ordner aus.
- `CC_PASSWORD` – ohne startet der Server nicht,
- die Sammlung **beschreibbar** eingehängt (ohne `:ro`), den Import-Ordner **in derselben Einhängung** – Dateien werden nur
  umbenannt, nie kopiert,
- damit ein besseres neues Buch ein altes ersetzen kann, auch `CC_DUPLICATES_MOVE_DIR`.

**Datei → Neue Comics importieren …** (oder der Knopf in der Werkzeugleiste) sieht nach und zeigt einen Plan. **Es ändert
sich nichts, bevor du „Ausführen“ drückst.** Für jedes Buch kannst du einen anderen Platz wählen oder es liegen lassen.

- **Wohin ein Buch kommt**: in den Ordner, den seine Serie schon hat; sonst in einen neuen, der so gebaut ist wie die
  Sammlung. Diese Ordnung liest der Server aus deinen Ordnern, je oberstem Ordner: `a/ab/Serie`, `a/Serie`, `Serie` oder
  gar keine Ordner, welche Wörter nicht mitzählen (`Die Schlümpfe` → `s/sc/`), Ordner je Jahr. Hat die Sammlung noch
  keine Ordnung, schlägt er `a/ab/Serie` vor. Unter „Neue Ordner“ wählst du eine andere Form; die Wahl bleibt gemerkt.
- **Mehrere oberste Ordner** (zum Beispiel einer je Sprache): Der Server richtet sich nach der Serie und nach den Wörtern
  im Dateinamen. Ist er nicht sicher, fragt er, und das Buch bleibt liegen, bis du wählst. Oder du sortierst vor: Was in
  `_Imports/deutsch/` liegt, kommt nach `deutsch/`.
- **Bücher, die du schon hast**: Es gelten die Regeln von „Duplikate finden“. Ist das alte genauso gut, wird das neue
  Exemplar **endgültig gelöscht** – oder in den Dubletten-Ordner verschoben, das wählst du im Dialog. Ist das neue besser,
  nimmt es den Platz des alten ein, und das alte wandert in den Dubletten-Ordner; gelöscht wird es nie. Selbst entscheidet
  der Server nur bei denselben Bytes oder durchgehend denselben Seiten; alles Unsichere zeigt er nur. Beim Löschen ist er
  noch strenger: Das Buch, das bleibt, muss jede Seite des neuen Exemplars haben (bis auf höchstens zwei
  zusätzliche am Anfang oder Ende, meist vom Scanner) und keine kaputte.
- Bücher, die sich nicht lesen lassen, keine Serie nennen oder deren Name vergeben ist, bleiben im Import-Ordner.

**Datei → Lose Comics gruppieren …** ist derselbe Plan für Bücher der Sammlung, die neben ihren Ordnern liegen, und für
Bände, die je einen eigenen Ordner haben (aus `g/go/godzilla 01 carlsen`, `g/go/godzilla 02 carlsen` … wird
`g/go/godzilla`). Er kann noch mehr:

- **Ordner derselben Serie** kommen zusammen: `Betty & Dodge` und `Betty und Dodge`, `Die Raecher` und `Die Rächer`,
  `OnkelDagobert` und `Onkel Dagobert`, `Frostfeuer Band` und `Frostfeuer`. Ein Ordner bleibt, der mit dem besser
  geschriebenen Namen, und die Bücher der anderen kommen hinein. Soll ein Ordner bleiben, wie er ist, nimm das Häkchen weg.
- **Vielleicht dieselbe Serie**: Namen, in denen ein Buchstabe anders ist, ein Umlaut verloren ging oder ein `und` fehlt,
  stehen in der Liste, aber ohne Häkchen – `Atlantis` und `Atlantic`, `King Kong` und `King und Kong` sehen sich genauso
  ähnlich wie zwei Schreibweisen eines Namens. Dasselbe gilt für Namen, die sich nur durch ein Leerzeichen
  oder durch ein Wort wie `Bd` oder `Nr` am Ende unterscheiden, wenn beide Ordner dieselben Bände haben und kein Band in
  beiden denselben Titel trägt (`Miracleman`, `Miracle Man`).
- **Bücher, deren Name keine Serie nennt** (`024 - Die große Flut.cbr`, jedes in einem eigenen Ordner): die einer Serie
  auswählen, ihren Namen eingeben, „Zuordnen“ drücken. Sie kommen in deren Ordner – den vorhandenen oder einen neuen.
- **Leere Ordner werden gelöscht**, die von vorher und die, die der Lauf zurücklässt. Die von vorher nennt der Plan; auch
  der Ordner eines Laufwerks, das gerade nicht eingehängt ist, sieht leer aus – sieh diese Liste durch.

Ein Buch, dessen Dateiname am neuen Platz vergeben ist, bleibt, und mit ihm sein Ordner. Lesestand, Cover und was die
Duplikatsuche weiß, gehen mit. Die Serienansicht der App vergleicht Namen genauso.

**Datei → Comics neu gruppieren …** bringt die Ordner der Serien in eine andere Ordnung: `a/ab/Serie`, `a/Serie` oder
`Serie`.

1. Die ganze Kategorie oder einen obersten Ordner wählen (zum Beispiel nur `deutsch`). Der Dialog zeigt die erkannte
   Ordnung.
2. Die neue Ordnung wählen. Der Plan nennt jeden Ordner mit altem und neuem Platz und der Zahl seiner Bücher; ein Filter
   findet einzelne, jeder lässt sich abwählen. Vor „Ordner verschieben“ ändert sich nichts.
3. Verschoben werden ganze Ordner mit allem darin; ihre Namen und die Dateien bleiben, wie sie sind. Nur die
   Buchstabenordner darüber ändern sich, und die danach leeren verschwinden – ebenso die Ordner, die schon vorher leer
   waren; der Plan nennt sie.

Was nicht eindeutig der Ordner einer Serie ist, bleibt liegen – lose Bücher, Haufen, Ordner mit `_` am Anfang, der Import-
und der Dubletten-Ordner –, und der Dialog nennt die Zahl. Liegt am neuen Platz schon etwas, bleibt der Ordner, wo er
ist: Dieser Befehl legt nie Ordner zusammen und kopiert oder löscht nie einen, in dem etwas liegt. Lesestand, Cover und was die Duplikatsuche weiß, gehen mit; nichts
muss neu gelesen werden. Zwischen zwei Ordnern lässt sich ein Lauf anhalten und abbrechen; noch einmal nachsehen macht mit
dem Rest weiter.

**Rückgängig**: Der letzte Lauf von „Lose Comics gruppieren …“ oder „Comics neu gruppieren …“ steht in `/config/regroup/`.
Denselben Dialog noch einmal öffnen und „Rückgängig …“ wählen: Der Plan zeigt den Weg zurück, nach denselben Regeln. Das
geht nur mit dem letzten Lauf, gleich welcher von beiden es war, auch nach einem Neustart des Servers. Ordner, die schon
vor dem Lauf leer waren, kommen nicht wieder.

**Datei → Leere Ordner löschen …** listet Ordner ohne jede Datei auf (`.DS_Store`, `Thumbs.db` und `desktop.ini` zählen
nicht) und löscht sie nach einem Klick. Der Import-Ordner, der Dubletten-Ordner und die Kategorie selbst bleiben. Auch der
Ordner eines Laufwerks, das gerade nicht eingehängt ist, sieht leer aus – sieh die Liste durch.

Im Log steht je Lauf eine Zeile mit Zahlen, ohne Namen. Jeder, der das Passwort kennt, kann das alles tun.

## Ohne Docker

```bash
pnpm install && pnpm build                       # Frontend → dist/comic-commander-tauri/browser
pnpm server:build                                # src-tauri/target/release/comic-commander-server
CC_CONFIG_DIR="$HOME/.config/comic-commander-server" \
CC_WEB_DIR="$PWD/dist/comic-commander-tauri/browser" \
CC_LIBRARY_ROOTS="$HOME/Comics" \
  src-tauri/target/release/comic-commander-server   # http://127.0.0.1:8080
```

Ohne `CC_BIND` hört der Server nur auf `127.0.0.1`. Eine andere Adresse verlangt `CC_LIBRARY_ROOTS` – sonst wäre
jedes Archiv und PDF des Rechners für das ganze Netz nur eine Kategorie entfernt. `--help` nennt alle Variablen,
`--healthcheck` fragt den laufenden Server (Exit-Code 0 = gesund).

## Schnittstelle (für Neugierige)

`POST /api/<command>` mit den Argumenten als JSON und dem Header `X-CC-Request: 1` – dieselben Namen wie die
Tauri-Commands (`docs/architecture.md`). Commands mit Ereignissen (`open_category`, `open_book`,
`start_generate_thumbs`, `start_find_duplicates`, `start_move_duplicates`, `start_filing_plan`, `start_filing`,
`attach_job`) antworten als `text/event-stream`: `result`, dann `message` je Ereignis,
am Ende `end`. Bilder: `GET /cover/<Kategorie>.<Buch>.<Größe>`, `GET /page/<Token>.<Seite>.<Breite>`,
`GET /download/<Kategorie>.<Buch>`. `GET /api/health` → `{ status, version, instance }`. Die Schnittstelle gehört
zur Oberfläche und kann sich mit jeder Version ändern.

## Grenzen

- Keine Benutzerkonten: ein Lesestand für alle, ein Passwort für alle.
- Oberfläche für Maus und Tastatur; auf dem Tablet geht, was Raster und Leser heute können (Tippen, Wischen).
- HTTP/1.1: je Browser sechs Verbindungen zum Server – ein laufender Scan und ein Job belegen je eine. Mehr bringt
  HTTP/2 über den Reverse Proxy.
- Kein OPDS, keine Offline-Nutzung.
