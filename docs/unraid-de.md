# Comic Commander auf Unraid

[English](unraid.md) · **Deutsch**

> Comic Commander als Docker-Container auf Unraid: die Sammlung liegt auf einem Share, gelesen wird im Browser.
> Alles zum Server selbst (Einstellungen, Sicherheit, Reverse Proxy): [`server-de.md`](server-de.md).
> Auf einem echten Unraid-Server ist das noch **nicht abgenommen** – Checkliste unten.

## Was du brauchst

- Unraid mit eingeschaltetem Docker-Dienst (das Image ist für amd64 und arm64 gebaut),
- einen Share mit den Comics, z. B. `/mnt/user/Media/comics`,
- das Image `ghcr.io/krocon/comic-commander` (entsteht mit dem nächsten veröffentlichten Release; zum Testen vorher:
  Abschnitt „Vor dem ersten Release testen“).

## Installieren (ohne Community Apps)

Unraid merkt sich jeden Container als XML-Vorlage auf dem Stick und bietet eigene Vorlagen unter
„Add Container“ an. Die Vorlage für Comic Commander liegt im Repo:
[`distribution/manifests/unraid/comic-commander.xml`](../distribution/manifests/unraid/comic-commander.xml).

1. Im Unraid-Terminal (oder per SSH) die Vorlage auf den Stick legen:

   ```bash
   wget -O /boot/config/plugins/dockerMan/templates-user/my-comic-commander.xml \
     https://raw.githubusercontent.com/krocon/comic-commander-tauri/main/distribution/manifests/unraid/comic-commander.xml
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
| Comics (Pfad) | `/comics` | – | der Share mit den Comics, **Read Only** genügt; nur Comic-Ordner mappen – was dort liegt, kann jeder im Netz herunterladen |
| Appdata (Pfad) | `/config` | `/mnt/user/appdata/comic-commander` | Kategorien, Lesestand, Einstellungen und der Cache (`cache/`, bis etwa 3 GB) |
| Password | `CC_PASSWORD` | leer | optional; dann fragt der Browser danach (Benutzername beliebig) |
| Allowed host names (advanced) | `CC_ALLOWED_HOSTS` | leer | nur für Reverse Proxy oder Namen mit Punkt, z. B. `comics.example.com,tower.fritz.box` |
| PUID / PGID (advanced) | | `99` / `100` | Benutzer `nobody`, Gruppe `users` – wie bei Unraid üblich |
| UMASK (advanced) | | `022` | Rechte neuer Dateien in appdata |

Unraids Docker-FAQ gilt auch hier: Was eine App in einen nicht gemappten Ordner schreibt, landet in `docker.img`.
Comic Commander schreibt nur nach `/config` – deshalb liegt auch der Cache dort.

## Mehrere Shares, mehrere Kategorien

- Weitere Shares unterhalb von `/comics` einhängen: „Add another Path“, Container Path `/comics/manga`, Host Path
  z. B. `/mnt/user/Media/manga`, Access Mode „Read Only“. Kategorien dürfen nur unter `/comics` liegen.
- In der Oberfläche: Menü **Category → Manage categories… → Add → Choose…** zeigt die Ordner des Containers. Je
  Kategorie ein Ordner, eigene Dateitypen (z. B. nur `.pdf` für Zeitschriften), Titel und Icon.
- Die alte `config.json` des früheren Comic-Commander-Servers lässt sich importieren („Import old config…“). Ihre
  Pfade (`/comics0`, `/comics1` …) müssen im neuen Container existieren: entweder dieselben Container-Pfade mappen
  und `CC_LIBRARY_ROOTS=/comics0:/comics1` setzen, oder die Ordner nach dem Import im Dialog neu wählen.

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

## Vor dem ersten Release testen

Das Image wird veröffentlicht, wenn ein GitHub-Release veröffentlicht wird (`docs/release.md`). Vorher:

- **Über GitHub**: Actions → **Docker** → „Run workflow“ mit „push“ → Tag `edge`. In der Vorlage als Repository
  `ghcr.io/krocon/comic-commander:edge` eintragen. (Das Paket nach dem ersten Push einmal auf „public“ stellen.)
- **Vom Mac**: Image für amd64 bauen, als Datei übertragen und auf Unraid laden:

  ```bash
  docker buildx build --platform linux/amd64 -t comic-commander:test --load .
  docker save comic-commander:test | gzip > comic-commander-test.tar.gz     # auf einen Share kopieren
  # auf Unraid:
  docker load < /mnt/user/…/comic-commander-test.tar.gz                     # Repository: comic-commander:test
  ```

## Abnahme auf Unraid (offen)

- [ ] Vorlage erscheint unter „Add Container“ → Template; alle Felder sind da, „Comics“ ist Pflicht.
- [ ] Container startet, Status „healthy“, der WebUI-Knopf öffnet die Oberfläche.
- [ ] Erststart bietet `/comics` an; Cover erscheinen; CBZ, CBR, PDF lassen sich lesen.
- [ ] `appdata/comic-commander/` enthält `categories.json` und `cache/`, Besitzer `nobody:users`; im Share der
      Comics ist nichts Neues entstanden.
- [ ] Zweites Gerät (Tablet) liest gleichzeitig; der Lesestand vom PC ist dort sichtbar.
- [ ] „Generate thumbnails…“ über die ganze Sammlung: Dauer notieren, Seite neu laden – der Job ist wieder da.
- [ ] Update des Containers: Kategorien und Lesestand bleiben; die offene Seite meldet den Neustart.
- [ ] Erstscan der echten Sammlung über `/mnt/user/…` (FUSE): Dauer notieren (`docs/architecture.md`, Messungen).
- [ ] Tastenkürzel in dem Browser, den du benutzt (`server-de.md`, Abschnitt Tastatur).

## Community Apps (später)

Für den Eintrag im Unraid-App-Store verlangt Unraid ein öffentliches Vorlagen-Repository mit OSI-Lizenz,
`ca_profile.xml` im Wurzelverzeichnis und einer XML je App unter `templates/`
([Starter](https://github.com/unraid/unraid-community-apps-starter),
[Einreichen](https://ca.unraid.net/submit/help)). Vorbereitet ist beides unter `distribution/manifests/unraid/`:
`comic-commander.xml` und der Entwurf `ca_profile.xml`. Schritte: Repo aus dem Starter anlegen (z. B.
`krocon/unraid-templates`), beide Dateien hineinkopieren, in der Vorlage `TemplateURL` auf die neue Adresse setzen,
auf `ca.unraid.net/submit` „Validate“ und „Scan“ ausführen und einreichen. Ein zweites Repo ist nur dafür nötig –
der Betrieb kommt ohne aus.
