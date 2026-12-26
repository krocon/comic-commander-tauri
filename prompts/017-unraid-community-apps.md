# Prompt 017: Eintrag in Unraids Community Apps

> Für eine neue Claude-Code-Sitzung im Repo `krocon/comic-commander-tauri`. Zuerst `CLAUDE.md` und
> `prompts/000-arbeitsweise.md` lesen. Kein Feature der App: kein Rust, kein Frontend. Die Phasen 2 und 3 aus 000
> entfallen, ein Design-Dokument ist nicht nötig.
> Braucht: 016 (Server, Image, Unraid-Vorlage). Stand der Angaben: 23.12.2026.

## Ziel

Ein öffentliches Vorlagen-Repository `krocon/unraid-templates`, das Marc auf `https://ca.unraid.net/submit/new`
einreichen kann, dazu Doku in diesem Repo, die zum veröffentlichten Image passt.

**Nicht deine Aufgabe:** Einreichen, Anmelden bei Unraid, Bedingungen annehmen, ein App-Release.

## Ausgangslage (geprüft)

- `ghcr.io/krocon/comic-commander` ist **öffentlich**: Tags `latest`, `1`, `1.1`, `1.1.0`, für amd64 und arm64.
- Lizenz MIT, Support-Link, Icon, Kategorien (`MediaApp:Books MediaServer:Books`) und WebUI der Vorlage passen.
- Leere Werte für `CC_PASSWORD` und `CC_ALLOWED_HOSTS` gelten im Server als „nicht gesetzt“ (`config.rs`). Unraid
  übergibt sie immer, auch leer. Hier ist nichts zu tun.
- `krocon/unraid-templates` gibt es noch nicht.

Regeln von Unraid (vor dem Start kurz auf Änderungen prüfen):
[Felder](https://ca.unraid.net/submit/help/xml-field-reference) ·
[Vorlagen, Kategorien, Bild-Hosts](https://ca.unraid.net/submit/help/repository-xml) ·
[Aufbau des Repos](https://ca.unraid.net/submit/help/builders) ·
[Starter](https://github.com/unraid/unraid-community-apps-starter)

## Was fehlt

| # | Befund | Lösung |
|---|---|---|
| 1 | Kein Vorlagen-Repo; Unraid empfiehlt **ein** eigenes Repo für alle Vorlagen | Phase 2 |
| 2 | `ca_profile.xml` beschreibt die App; laut Unraid soll dort nur der **Einreicher** stehen | Text unten |
| 3 | Den fünf `Variable`-Einträgen der Vorlage fehlt `Mode=""` (Unraid will alle neun Attribute) | ergänzen |
| 4 | `TemplateURL` zeigt auf dieses Repo | auf das neue Repo setzen |
| 5 | `docs/unraid.md` ist das `ReadMe` („Read Me First“ im Store), sagt aber „not been accepted“ und „published with the next release“ | Phase 3 |
| 6 | `README*.md`, `docs/unraid*.md` und `site/index.html` sagen, das Image komme erst noch | Phase 3 |
| 7 | Die Screenshots `site/img/grid.png` und `shelf.png` zeigen Cover handelsüblicher Comics und das macOS-Fenster statt der Browser-Oberfläche | Phase 1 |

## Phase 1 – Screenshots

- Server lokal starten (Docker, oder ohne Docker nach `docs/server.md`), als Sammlung **nur** gemeinfreie oder
  CC-Comics aus `docs/test-comics/` (`download_comics.sh`; Lizenzen in `QUELLEN.md` prüfen).
- Drei PNGs aus dem Browser, ca. 1440 × 900: Raster, Regal, Leser. Keine privaten Pfade oder Hostnamen im Bild.
- Ablage im neuen Repo unter `images/comic-commander/` (`grid.png`, `shelf.png`, `reader.png`). Verlangt eine
  CC-Lizenz Namensnennung, steht sie im README des neuen Repos.
- Lassen sich keine Screenshots machen: `<Screenshot>` weglassen (das Feld ist freiwillig) und im Bericht nennen,
  nicht die alten Bilder nehmen.

## Phase 2 – Vorlagen-Repo lokal anlegen

Neben diesem Repo als `../unraid-templates`, Branch `main`, aufgebaut wie der Starter, ohne dessen Beispieldateien:

```
README.md                      kurz, englisch: Inhalt, Link zur App, Support, Bildnachweise
LICENSE                        MIT, © 2026 Marc Kronberg
.gitignore
ca_profile.xml
icon.png                       Kopie von src-tauri/icons/128x128@2x.png (Marc kann es durch ein eigenes Bild ersetzen)
images/comic-commander/icon.png, grid.png, shelf.png, reader.png
templates/comic-commander.xml
```

`ca_profile.xml`:

```xml
<?xml version="1.0"?>
<CommunityApplications>
  <Profile>
    Hi, I'm Marc Kronberg, an independent software developer from Germany. I build open-source tools, run Unraid at home and share the apps I made for my own server.
  </Profile>
  <Icon>https://raw.githubusercontent.com/krocon/unraid-templates/main/icon.png</Icon>
  <WebPage>https://krocon.de</WebPage>
</CommunityApplications>
```

`templates/comic-commander.xml`: Kopie von `distribution/manifests/unraid/comic-commander.xml` mit diesen Änderungen:

- `TemplateURL` → `https://raw.githubusercontent.com/krocon/unraid-templates/main/templates/comic-commander.xml`
- `Icon` und `Screenshot` → `https://raw.githubusercontent.com/krocon/unraid-templates/main/images/comic-commander/…`
- `Mode=""` bei `CC_PASSWORD`, `CC_ALLOWED_HOSTS`, `PUID`, `PGID`, `UMASK`
- Kopfkommentar kürzen: Verweis auf `docs/unraid.md` genügt
- sonst nichts ändern, vor allem nicht `Name`, `Repository`, Ports und Pfade

Prüfen:

- `xmllint --noout` für beide XML-Dateien
- Skript, einmalig: jedes `<Config>` hat alle neun Attribute (`Name Target Default Mode Description Type Display
  Required Mask`), `[PORT:8080]` passt zum Target des Port-Eintrags, jede Bild-URL hat eine Datei im neuen Repo
- `docker manifest inspect ghcr.io/krocon/comic-commander:latest` **ohne** Anmeldung zeigt amd64 und arm64

🛑 **Anhalten:** Marc Dateien und Screenshots zeigen und zwei Dinge fragen:

1. Darf das Repo öffentlich angelegt werden? Erst nach dem Ja:
   `gh repo create krocon/unraid-templates --public --source ../unraid-templates --push`
2. Sind die offenen Punkte der Abnahme (nächster Abschnitt) inzwischen erledigt?

Nach dem Push alle URLs aus beiden XML-Dateien mit `curl -fsSI` abrufen: jede muss 200 liefern.

## Abnahme auf Unraid – Stand 23.12.2026

Unraid 7.3.1, Image 1.1.0 (`latest`), Container **von Hand** über „Add Container“ angelegt (nicht aus der Vorlage),
`/mnt/user/Media/comics` als `/comics` (`ro`), 40 Bücher.

| Punkt der Checkliste | Ergebnis |
|---|---|
| Vorlage unter „Add Container“, alle Felder | **offen** |
| Container startet, healthy, Oberfläche | ✅ Oberfläche über die Adresse geöffnet, WebUI-Knopf nicht geklickt |
| Erststart bietet `/comics` an, Cover, Lesen | ✅ mit CBR; **offen:** CBZ und PDF |
| appdata: `categories.json`, `cache/`, Besitzer | ✅ Besitzer `nobody`, Gruppe nicht geprüft; Share ist `ro` gemountet |
| Zweites Gerät, gemeinsamer Lesestand | **offen** |
| „Generate thumbnails…“ | teilweise: „Alle Cover sind schon da“, kein langer Lauf |
| Update des Containers | **offen**; Neustart geprüft: Kategorie und Lesestand bleiben |
| Erstscan der echten Sammlung, Dauer | 40 Bücher in wenigen Sekunden, nicht genau gemessen; große Sammlung **offen** |
| Tastenkürzel | nur `n`, `3`, `Esc` in Chrome |

## Phase 3 – Doku in diesem Repo

Branch `feat/unraid-community-apps`. Englisch und Deutsch immer gleich halten.

- **Eine Quelle:** Die Vorlage lebt ab jetzt nur in `krocon/unraid-templates`. `distribution/manifests/unraid/`
  löschen und Verweise umstellen: `CLAUDE.md`, `distribution/README.md`, `prompts/README.md`, `docs/unraid.md`,
  `docs/unraid-de.md` (Link und `wget`-Adresse). `prompts/done/` bleibt unverändert.
- `docs/unraid*.md`: „Image kommt mit dem nächsten Release“ streichen; „Testing before the first release“ zu
  „Testing a build before a release“ umschreiben (`edge`, eigenes Image); „Community Apps (later)“ auf den Stand
  bringen: Vorlagen-Repo vorhanden, Einreichung offen. **Nicht** behaupten, die App sei schon im Store.
- Hinweis „not been accepted“ in `docs/unraid*.md` und `README*.md` sowie die Checkliste: nur die Punkte abhaken, die
  Marc bestätigt hat. Der Hinweis entfällt erst, wenn alle wesentlichen Punkte erledigt sind (Start, Erststart,
  Lesen, nichts in den Share geschrieben, Update).
- `README*.md`: Satz zum noch fehlenden Image durch „amd64 + arm64, published with every release“ ersetzen.
- `site/index.html`: alle Stellen zu „next release after 1.0.1“ und zum Image aus dem Quellcode auf 1.1.0 bringen;
  vorher am Code und an den Release Notes prüfen, dass die Funktion in 1.1.0 enthalten ist.
- `prompts/README.md`: Zeile für 017, Folge-Idee „Community Apps“ entfernen; diesen Prompt nach `prompts/done/`.

`pnpm check` muss grün sein. Commits nach Conventional Commits, Branch pushen, PR anlegen, nicht selbst mergen.

## Fertig, wenn

- [ ] `krocon/unraid-templates` ist öffentlich, mit `LICENSE`, `ca_profile.xml` und `templates/comic-commander.xml`
- [ ] alle URLs in beiden XML-Dateien liefern 200, das Image ist ohne Anmeldung abrufbar
- [ ] kein Verweis mehr auf `distribution/manifests/unraid` außerhalb von `prompts/done/`
- [ ] keine Aussage mehr, das Image sei noch nicht veröffentlicht
- [ ] `pnpm check` grün, PR offen

**Bericht am Ende:** Repo-URL, PR-URL, offene Punkte der Abnahme. Dazu die Schritte für Marc: PR mergen (das `ReadMe`
der Vorlage zeigt auf `main`), dann auf `https://ca.unraid.net/submit/new` anmelden,
`https://github.com/krocon/unraid-templates` eintragen, **Validate** und **Scan** ausführen, einreichen.
