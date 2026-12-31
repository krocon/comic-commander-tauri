# Comic Commander auf Unraid

[English](unraid.md) · **Deutsch**

Unraid® is a registered trademark of Lime Technology, Inc. This application is not affiliated with, endorsed, or sponsored by Lime Technology, Inc.

> Comic Commander als Docker-Container auf Unraid: die Sammlung liegt auf einem Share, gelesen wird im Browser.
> Alles zum Server selbst (Einstellungen, Sicherheit, Reverse Proxy): [`server-de.md`](server-de.md).
> Auf einem echten Unraid-Server ist das noch **nicht vollständig abgenommen** – was offen ist, zeigt die Checkliste
> am Ende.

## Was du brauchst

- Unraid mit eingeschaltetem Docker-Dienst (das Image ist für amd64 und arm64 gebaut),
- einen Share mit den Comics, z. B. `/mnt/user/Media/comics`,
- das Image `ghcr.io/krocon/comic-commander` – öffentlich, erscheint mit jedem Release, ohne Anmeldung abrufbar.

## Installieren (ohne Community Apps)

Unraid merkt sich jeden Container als XML-Vorlage auf dem Stick und bietet eigene Vorlagen unter
„Add Container“ an. Die Vorlage für Comic Commander liegt im Vorlagen-Repository `krocon/unraid-templates`:
[`templates/comic-commander.xml`](https://github.com/krocon/unraid-templates/blob/main/templates/comic-commander.xml).

1. Im Unraid-Terminal (oder per SSH) die Vorlage auf den Stick legen:

   ```bash
   wget -O /boot/config/plugins/dockerMan/templates-user/my-comic-commander.xml \
     https://raw.githubusercontent.com/krocon/unraid-templates/main/templates/comic-commander.xml
   ```

2. Docker-Tab → **Add Container** → oben im Auswahlfeld **Template** unter den eigenen Vorlagen
   („User templates“) `comic-commander` wählen.
3. Felder ausfüllen (Tabelle unten) – Pflicht ist nur **Comics**: der Share mit der Sammlung.
4. **Apply**. Unraid lädt das Image und startet den Container.
5. Im Docker-Tab auf das Icon klicken → **WebUI**. Der erste Start bietet `/comics` als Kategorie an.

Den Ablageort der Vorlagen (`templates-user`) nennen die Community-Anleitungen; liegt er bei dir woanders, zeigt
`ls /boot/config/plugins/dockerMan/` den richtigen Ordner. Ohne Vorlage geht es auch: „Add Container“, Repository
`ghcr.io/krocon/comic-commander:latest`, und die Einträge der Tabelle von Hand anlegen.

### Felder der Vorlage

| Feld | Im Container | Vorgabe | Bedeutung |
|---|---|---|---|
| WebUI (Port) | `8080` | `8080` | Port der Oberfläche; bei Konflikt nur den Host-Port ändern |
| Comics (Pfad) | `/comics` | – | der Share mit den Comics, **Read Only** genügt – „Read/Write“ nur für einen Dubletten- oder Import-Ordner; nur Comic-Ordner mappen – was dort liegt, kann jeder im Netz herunterladen |
| Appdata (Pfad) | `/config` | `/mnt/user/appdata/comic-commander` | Kategorien, Lesestand, Einstellungen und der Cache (`cache/`, bis etwa 3 GB) |
| Password | `CC_PASSWORD` | leer | optional; dann fragt der Browser danach (Benutzername beliebig) |
| Duplicates folder (advanced) | `CC_DUPLICATES_MOVE_DIR` | leer | optional; dann darf der Server überzählige Exemplare dorthin verschieben, siehe [unten](#duplikate-aufräumen) |
| – | `CC_IMPORT_DIR` | – | optional; ein Ordner für neue Comics, die der Server in die Sammlung einsortiert, siehe [unten](#neue-comics-importieren). Die Vorlage hat dafür noch kein Feld: eine **Variable** ergänzen |
| Allowed host names (advanced) | `CC_ALLOWED_HOSTS` | leer | nur für Reverse Proxy oder Namen mit Punkt, z. B. `comics.example.com,tower.fritz.box` |
| PUID / PGID (advanced) | | `99` / `100` | Benutzer `nobody`, Gruppe `users` – wie bei Unraid üblich |
| UMASK (advanced) | | `022` | Rechte neuer Dateien in appdata |

Unraids Docker-FAQ gilt auch hier: Was eine App in einen nicht gemappten Ordner schreibt, landet in `docker.img`.
Comic Commander schreibt nur nach `/config` (und in die Sammlung, wenn du einen Dubletten- oder Import-Ordner setzt) – deshalb liegt auch der Cache dort.

## Mehrere Shares, mehrere Kategorien

- Weitere Shares unterhalb von `/comics` einhängen: „Add another Path“, Container Path `/comics/manga`, Host Path
  z. B. `/mnt/user/Media/manga`, Access Mode „Read Only“. Kategorien dürfen nur unter `/comics` liegen.
- In der Oberfläche: Menü **Category → Manage categories… → Add → Choose…** zeigt die Ordner des Containers. Je
  Kategorie ein Ordner, eigene Dateitypen (z. B. nur `.pdf` für Zeitschriften), Titel und Icon.
- Die alte `config.json` des früheren Comic-Commander-Servers lässt sich importieren („Import old config…“). Ihre
  Pfade (`/comics0`, `/comics1` …) müssen im neuen Container existieren: entweder dieselben Container-Pfade mappen
  und `CC_LIBRARY_ROOTS=/comics0:/comics1` setzen, oder die Ordner nach dem Import im Dialog neu wählen.

## Duplikate aufräumen

**Der kurze Weg: ein Klick im Browser.** Einmal einrichten:

1. Einen leeren Ordner für die Exemplare **neben** den Comics anlegen, z. B. `/mnt/user/Media/comics/_Dubletten` neben
   `/mnt/user/Media/comics/deutsch`. PUID/PGID (`99`/`100`) braucht in beiden Schreibrechte.
2. In den Container-Einstellungen **Comics** auf den Ordner legen, der beide enthält (`/mnt/user/Media/comics`), und
   auf „Read/Write“ stellen. Ein **Password** setzen. Als **Duplicates folder** `/comics/_Dubletten` eintragen (unter
   „Show more settings …“; einem Container, der vor dem 27.12.2026 installiert wurde, kann das Feld fehlen: dann eine
   **Variable** mit dem Key `CC_DUPLICATES_MOVE_DIR` ergänzen).
3. War vorher nur `deutsch` eingehängt? Dann in der App den Ordner der Kategorie neu wählen: `/comics/deutsch`.
   Lesepositionen hängen am Pfad eines Buchs und beginnen von vorn.

Ab dann: **Datei → Duplikate finden … → Suchen → … Gruppen zeigen → … Exemplare aufräumen**. Hänge den Ordner für die
Exemplare nicht als eigenen Pfad ein: Das gilt als anderes Laufwerk, und der Server benennt nur um, er kopiert nie.
Verschoben werden nur sichere Treffer (dieselbe Datei oder durchgehend dieselben Seiten), gelöscht wird nie ein Buch
der Sammlung – den Ordner leerst du.

**Mit einer nur lesbaren Sammlung** geht es über ein Skript: „Skript exportieren …“, „Anfang der Pfade ersetzen“ von
`/comics` auf den Host-Pfad, z. B. `/mnt/user/Media/comics`; Ordner für die Exemplare z. B.
`/mnt/user/Media/comics/_Dubletten`. „Auf dem Server ablegen“ (nur mit **Password**, sonst „Herunterladen“) schreibt es
nach `/mnt/user/appdata/comic-commander/exports/`; ausführen im Unraid-Terminal mit `sh <Datei>`.

Beide Wege erklärt [`server-de.md`](server-de.md#duplikate-aufräumen).

Beide Wege sind auf einem echten Unraid-Server noch nicht ausprobiert. Kennt das Dateisystem der User Shares (shfs)
kein Umbenennen ohne Ersetzen, verlinkt der Server die Datei zuerst unter dem neuen Namen oder prüft, ob der Name frei
ist, und benennt dann um.

## Neue Comics importieren

Einmal einrichten, zusätzlich zu den Schritten 1 bis 3 oben (ein Ordner, der alles enthält, „Read/Write“, ein
**Password**):

1. Einen Ordner für neue Comics neben den anderen anlegen, z. B. `/mnt/user/Media/comics/_Imports`. PUID/PGID (`99`/`100`)
   braucht dort Schreibrechte – und in der ganzen Sammlung, denn die Bücher wandern hinein.
2. Dem Container eine **Variable** geben: Key `CC_IMPORT_DIR`, Wert `/comics/_Imports`.
3. Die Kategorie sollte der Ordner über beiden sein, z. B. `/comics`.

**Der Container startet nicht**, und im Log steht

- `CC_IMPORT_DIR (/comics/_Imports): Read-only file system (os error 30)`: Der Pfad **Comics** ist noch „Read Only“
  eingehängt (so steht es in der Vorlage). Container bearbeiten, beim Pfad auf „Edit“ klicken, Access Mode auf
  „Read/Write“ stellen. Mit den Rechten des Ordners hat das nichts zu tun.
- `… Permission denied (os error 13)`: PUID/PGID darf dort nicht schreiben, siehe Schritt 1.

Ab dann: Comics nach `_Imports` kopieren und im Browser **Datei → Neue Comics importieren …** wählen. Ein Plan zeigt, wohin
jedes Buch kommt und welche du schon hast; vor „Ausführen“ ändert sich nichts. Was in `_Imports/<Ordner>/` liegt, kommt in
den obersten Ordner dieses Namens. Im selben Menü stehen „Lose Comics gruppieren …“ (legt auch Ordner derselben Serie
zusammen), „Comics neu gruppieren …“ (die Ordner der Serien in eine andere Ordnung) – beide löschen leere Ordner und lassen
sich zurücknehmen – und „Leere Ordner löschen …“. Die Regeln stehen in
[`server-de.md`](server-de.md#importieren-und-einsortieren).

**Einen Ordner neu gruppieren, der auf mehreren Platten liegt**: Ein User Share zeigt einen Ordner, von dem jede Platte
einen Teil hat. Das Umbenennen erledigt dann das Dateisystem von Unraid (shfs). Der Server kopiert nie: Weigert sich shfs,
bleibt der Ordner liegen und wird am Ende genannt; bleibt ein Teil zurück, sagt der Dialog das. In einem
Container mit zwei über mergerfs verbundenen Platten ging es hin und zurück, wenn das Dateisystem den neuen Platz auf jeder
Platte anlegt; das echte shfs ist nicht ausprobiert. Probiere es deshalb zuerst mit einem Ordner („Alle“ ausschalten, dann einen anhaken) und sieh dir beide Plätze an – „Rückgängig …“ holt ihn zurück.

Auf einem echten Unraid-Server ist das noch nicht ausprobiert.

## Erreichbarkeit

- Im Heimnetz: `http://<IP>:8080` oder `http://tower:8080` – beides geht ohne weitere Einstellung, ebenso
  `tower.local`. Ein Name mit Punkt wie `tower.fritz.box` muss in **Allowed host names** stehen, sonst antwortet der
  Server mit `403` und nennt den fehlenden Namen (auch im Container-Log).
- Von außen nur über einen Reverse Proxy mit HTTPS (Nginx Proxy Manager, SWAG): Schritte in
  [`server-de.md`](server-de.md#zugang-und-sicherheit). Dann **Password** setzen.

## Update und Sicherung

- **Update**: Docker-Tab → „Check for Updates“ → „apply update“. Kategorien, Lesestand und Cache bleiben in appdata.
  Offene Browser-Seiten zeigen nach dem Update „The server was started again“ – neu laden.
- **Sicherung**: `appdata/comic-commander/` enthält alles; `cache/` ist entbehrlich (wird neu erzeugt) und kann im
  Backup ausgenommen werden.
- **Neues `docker.img`**: Container über „Add Container“ → Template „comic-commander“ (unter „User templates“) neu
  anlegen – die Vorlage auf dem Stick kennt alle Felder noch.

## Wenn etwas nicht geht

| Bild | Ursache und Abhilfe |
|---|---|
| WebUI zeigt `Comic Commander does not answer to the host name …` | Name mit Punkt oder Proxy-Domain: in „Allowed host names“ eintragen |
| Container stoppt sofort, Log: `the config folder /config cannot be written` | appdata gehört einem anderen Benutzer: PUID/PGID prüfen oder Ordner mit `chown -R 99:100` anpassen |
| Erststart bietet keinen Ordner an, Log: `/comics is not there – is the folder mapped?` | Pfad „Comics“ fehlt |
| Kategorie: „The folder must be inside the library of the server.“ | Ordner liegt nicht unter `/comics` – Share darunter mappen |
| Cover erscheinen langsam | erster Durchlauf: Cover werden erzeugt und dann aus `cache/` geliefert; „Generate thumbnails…“ erzeugt alle im Voraus |
| Umlaute in Ordnernamen | Ordner immer über „Choose…“ wählen, nicht tippen (macOS schreibt Namen in anderer Unicode-Form auf den Share) |

Log des Containers: Docker-Tab → Icon → **Logs**. Dort steht beim Start, was der Server benutzt (Ordner, Passwort
an/aus, erlaubte Namen); Zugriffe und Dateinamen werden nicht protokolliert.

## Einen Stand vor dem Release testen

`latest` und die Versions-Tags erscheinen zusammen mit einem GitHub-Release ([`release.md`](release.md)). Wer etwas
Neueres ausprobieren will:

- **Über GitHub**: Actions → **Docker** → „Run workflow“ mit „push“ → Tag `edge`. Im Container als Repository
  `ghcr.io/krocon/comic-commander:edge` eintragen, danach wieder `:latest`.
- **Ein eigenes Image, vom Mac**: für amd64 bauen, als Datei übertragen und auf Unraid laden:

  ```bash
  docker buildx build --platform linux/amd64 -t comic-commander:test --load .
  docker save comic-commander:test | gzip > comic-commander-test.tar.gz     # auf einen Share kopieren
  # auf Unraid:
  docker load < /mnt/user/…/comic-commander-test.tar.gz                     # Repository: comic-commander:test
  ```

## Abnahme auf Unraid (teilweise offen)

Stand 23.12.2026: Unraid 7.3.1, Image 1.1.0 (`latest`), einmal mit einem von Hand angelegten Container und einmal aus
der Vorlage installiert; ein Share mit 48 Büchern nur lesend als `/comics` eingehängt.

- [x] Vorlage erscheint unter „Add Container“ → Template; alle Felder sind da, „Comics“ ist Pflicht.
- [x] Container startet, Status „healthy“ (nach höchstens 13 s), der **WebUI**-Knopf öffnet die Oberfläche.
- [x] Erststart bietet `/comics` an; Cover erscheinen; CBR lässt sich lesen.
- [ ] CBZ und PDF lassen sich lesen (in der Sammlung nicht vorhanden).
- [x] `appdata/comic-commander/` enthält `categories.json` und `cache/`, Besitzer `nobody:users`; in den Share der
      Comics kann nichts geschrieben werden (nur lesend eingehängt).
- [ ] Zweites Gerät (Tablet) liest gleichzeitig; der Lesestand vom PC ist dort sichtbar.
- [x] „Generate thumbnails…“ über die ganze Sammlung: 24 fehlende Cover in etwa 1,1 s; nach dem Neuladen der Seite ist
      der Job wieder da.
- [x] Neustart des Containers: Kategorien und Lesestand bleiben.
- [ ] Update des Containers: Kategorien und Lesestand bleiben; die offene Seite meldet den Neustart.
- [x] Erstscan über `/mnt/user/…` (FUSE): 48 Bücher in etwa 0,1 s.
- [ ] Erstscan und Thumbnails einer großen Sammlung: Dauer notieren (`docs/architecture.md`, Messungen).
- [x] Tastenkürzel in Chrome 159 (macOS): Pfeile und `Enter` im Raster, `n`, `1`, `2`, `3`, `+` und `Esc` im Leser.

Seit Design 018, noch nicht ausprobiert:

- [ ] „Skript exportieren …“, auf dem Server abgelegt, im Unraid-Terminal ausgeführt: Exemplare und Vorschaubilder
      liegen im Ordner.
- [ ] `CC_DUPLICATES_MOVE_DIR` mit beschreibbarem Share: Exemplare werden verschoben, die nächste Suche findet sie
      nicht; mit nur lesbarem Share stoppt der Container mit dem Grund im Log.

Seit Design 021, noch nicht ausprobiert:

- [ ] `CC_IMPORT_DIR`: ein neuer Band landet im Ordner seiner Serie, ein zweites Exemplar verschwindet, ein besserer Scan
      ersetzt den alten; Dauer bei einer großen Sammlung notieren. Dateien, die ein anderer Benutzer über SMB kopiert hat,
      lassen sich verschieben (Rechte!).

Seit Design 022, noch nicht ausprobiert:

- [ ] „Comics neu gruppieren …“ mit einem Ordner, dessen Dateien auf mehreren Platten liegen
      (`ls -d /mnt/disk*/Media/comics/…` zeigt es): Danach hat ihn jede Platte am neuen Platz und keine am alten;
      „Rückgängig …“ holt ihn zurück.
- [ ] Dasselbe für einen ganzen obersten Ordner: Dauer notieren; Lesestand und Cover eines der Bücher sind noch da.

Seit Design 023, noch nicht ausprobiert:

- [ ] „Lose Comics gruppieren …“ mit zwei Ordnern einer Serie auf verschiedenen Platten: Danach liegen alle Bücher in einem
      Ordner, und der andere ist auf jeder Platte weg; „Rückgängig …“ holt sie zurück; Zeit bei einer großen Sammlung
      notieren.

## Community Apps

Comic Commander steht seit Dezember 2026 im App-Store von Unraid: unter **Apps** nach `comic-commander` suchen. Wer wie
oben beschrieben von Hand installiert, bekommt denselben Container.

Die Vorlage liegt nur im Repository [`krocon/unraid-templates`](https://github.com/krocon/unraid-templates), mit
`ca_profile.xml` im Wurzelverzeichnis und der Vorlage unter `templates/`. Änderungen gehören dorthin; Community Apps
liest das Repository von selbst neu ein, eine neue Einreichung ist nicht nötig
([Hilfe](https://ca.unraid.net/submit/help)).
