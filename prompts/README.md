# Feature-Prompts – Comic Commander (Tauri)

Arbeitsaufträge für die Weiterentwicklung, jeweils für **eine neue Claude-Sitzung** im Repo. Jeder Prompt führt in
Phasen vom Design über Rust- und Frontend-Tests bis zur Ende-zu-Ende-Prüfung und hält nach dem Design an
(Freigabe). Gemeinsame Regeln: [000-arbeitsweise.md](000-arbeitsweise.md).

**So startet man einen Prompt:** neue Sitzung im Repo, dann z. B.
„Lies `prompts/000-arbeitsweise.md` und führe `prompts/005-leser.md` aus.“

**Erledigte Prompts** liegen unter [`done/`](done/) (Auftrag + `*.design.md`); Kürzel wie „003 E4“ in Code und Doku
verweisen auf ihre Entscheidungen.

Herkunft: Analyse der Vorlage comiccommander (`docs/legacy-analysis.md`), Architektur und wiederverwendbarer Code aus
files-and-folders-tauri (`CLAUDE.md` §8), GuiExpert Table 1.1.102 im Cover-Grid-Modus.

## Reihenfolge

Kritischer Pfad zum ersten nutzbaren Stand (Grid mit Covern + Leser): **001 → 002 → 003 → 004 → 005**. Danach 006/007
in beliebiger Reihenfolge, 008 → 009, dann 010–013.

| Nr. | Prompt | Inhalt | Braucht | Umfang | Status |
|---|---|---|---|---|---|
| 000 | [000-arbeitsweise.md](000-arbeitsweise.md) | gemeinsamer Ablauf, Phasen, Regeln | – | – | – |
| 001 | [001-grundgeruest.md](done/001-grundgeruest.md) | Walking Skeleton: Tauri 2 + Angular 22 + Rust, Fassade, `scan_library`, Liste, Tests, Icon | – | M | ✅ 22.10.2026 |
| 002 | [002-kategorien-scan.md](done/002-kategorien-scan.md) | Kategorien zur Laufzeit verwalten (Titel, `baseDir`, `bookExtensions`, Icon, Thumb-Größen, Anfangsfilter), Import der alten `config.json`, Ordnerdialog, Scan gestreamt + abbrechbar, Cache im App-Cache | 001 | M | ✅ 22.10.2026 |
| 003 | [003-cover-thumbnails.md](done/003-cover-thumbnails.md) | Archive lesen (ZIP/RAR/7z/TAR nach Inhalt), Cover-Wahl, Thumbnails + Cache, alte Sidecars, URI-Schema | 001, 002 | L | ✅ 22.10.2026 |
| 004 | [004-cover-grid.md](done/004-cover-grid.md) | GuiExpert Cover-Grid, Renderer, Größen, Filter `+/-`, Serie filtern, Tastatur, Aktionen je Buch, Scrollposition | 002, 003 | L | ✅ 22.10.2026 |
| 005 | [005-leser.md](done/005-leser.md) | Leser: Einzelseite/fortlaufend, Blättern wie Vorlage, Seiten direkt aus dem Archiv, Vorausladen, Position merken | 003, 004 | L | ✅ 23.10.2026 |
| 006 | [006-pdf.md](done/006-pdf.md) | PDF: Seitenzahl, Cover, Seiten rendern (Renderer-Entscheidung), Schnellweg eingebettete JPEGs | 003, 005 | M–L | ✅ 23.10.2026 |
| 007 | [007-thumbs-generieren.md](done/007-thumbs-generieren.md) | Job-Engine (schlank) + fehlende Thumbnails im Stapel mit Fortschritt, Restzeit, Pause, Abbruch | 003 | M | ✅ 23.10.2026 |
| 008 | [008-aktionen-menue-tastatur.md](done/008-aktionen-menue-tastatur.md) | Aktionskatalog, Keymaps je OS, native/HTML-Menüleiste, Kontextmenü, Befehlspalette, About | 004, 005 | M | ✅ 23.10.2026 |
| 009 | [009-einstellungen-themes-i18n.md](done/009-einstellungen-themes-i18n.md) | Einstellungen + Dialog, Farbschemata, Deutsch/Englisch zur Laufzeit | 004, 005, 008 | M | ✅ 07.12.2026 |
| 010 | [010-duplikate.md](done/010-duplikate.md) | Duplikate: identisch, ähnlich (pHash), Namensnähe; Vergleich mit Covern, Papierkorb | 003, 004, 007 | M–L | ✅ 07.12.2026 (Papierkorb auf Windows/Linux und auf Netzlaufwerken nicht abgenommen) |
| 011 | [011-metadaten-serien.md](done/011-metadaten-serien.md) | *optional*: ComicInfo.xml, Serie/Nummer, Serien- und Ordneransicht | 002, 004 | M | ✅ 23.10.2026 |
| 012 | [012-release-distribution.md](done/012-release-distribution.md) | Version, Lizenzen (unRAR, PDF), Pakete je OS, CI-Vorlagen, Signierung vorbereiten | – | M | ✅ 07.12.2026: dazu Dateizuordnung (E1), `docs/licenses.md`; Auto-Update entschieden: später (E2, `docs/release.md`) |
| 013 | [013-feature-paritaet.md](done/013-feature-paritaet.md) | Matrix gegen comiccommander mit Testbelegen, Lücken → neue Prompts | 002–010 | S–M | ✅ 07.12.2026: [`docs/feature-parity.md`](../docs/feature-parity.md) – keine Lücke; Messung mit der echten Sammlung offen (nicht eingehängt) |
| 014 | [014-zoom-modi.md](done/014-zoom-modi.md) | Leser: Zoom-Modi (Fit width/height/page, Full size), Zoom-Regler, Drehen links/rechts, dezente Toolbar mit sanftem Aus-/Einblenden | 005, 006, 008 | M | ✅ 23.10.2026 |
| 015 | [015-regalansicht.md](done/015-regalansicht.md) | Darstellung „Regal“ wie die iBooks-Fotos (`img*.png`): Holzrückwand, Seitenwände, Böden mit Schatten, Bildfragmente; umschaltbar zum Raster | 004, 008, 011 | M–L | ✅ 24.10.2026 |
| 016 | [016-unraid-docker.design.md](done/016-unraid-docker.design.md) | Unraid/Docker: Server-Modus (HTTP statt Tauri-IPC, Oberfläche im Browser), Container-Image, Unraid-Vorlage – Auftrag steht im Design-Dokument | 002–008, 011, 014, 015 | L | ✅ 07.12.2026 (Abnahme auf Unraid teilweise offen: `docs/unraid.md`) |
| 018 | [018-dubletten-anderer-scan.md](done/018-dubletten-anderer-scan.md) | Dubletten: derselbe Band als anderer Scan (Kandidaten + Abgleich aller Seiten), Regeln „welches bleibt“ (vollständiger, Toleranz bei der Auflösung, Schlussentscheid für byte-gleiche), Aufräumen in einen Dubletten-Ordner (im Server nur mit Schalter am Container) oder als Skript, Vorschaubilder gehen mit; Abbrechen zeigt ein Zwischenergebnis, der Cache wird während des Laufs gespeichert, Dauer und Restzeit je Phase; Messwerkzeug [`018-messung/`](done/018-messung/) | 010, 011, 016 | L | ✅ 26.12.2026 (Docker, Unraid, NAS und echtes Fenster nicht geprüft; keine größere Demo-Basis) |
| 019 | [019-filter-wortfolge.md](done/019-filter-wortfolge.md) | Filter: Wortfolge in `'…'` oder `"…"` (Wörter direkt hintereinander, Trennzeichen egal), auch als `+'…'` und Ausschluss `-'…'` | 004, 011 | S | ✅ 26.12.2026 (echtes Fenster, Windows und Linux nicht geprüft) |
| 020 | [020-duplikat-cache-grosse-sammlung.md](020-duplikat-cache-grosse-sammlung.md) | Fix: der Duplikat-Cache verliert bei großen Sammlungen nicht mehr alle Seitenfolgen auf einmal (Grenze 128 MiB); dazu, nur nach Messung, weniger Kandidaten in Phase 4 | 010, 018 | M | Teil A ✅ 28.12.2026 ([Design](020-duplikat-cache-grosse-sammlung.design.md), auf dem NAS nicht geprüft); Teil B offen |
| 021 | [021-import-einsortieren.md](done/021-import-einsortieren.md) | Server: neue Comics aus einem Import-Ordner einsortieren (Ordnung wird aus der Sammlung gelesen, Dubletten nach den Regeln aus 010/018), lose Bücher gruppieren, leere Ordner löschen | 010, 016, 018 | L | ✅ 28.12.2026 (Container geprüft; echtes Unraid und NAS nicht) |
| 022 | [022-verbesserungen-1.6.0.design.md](done/022-verbesserungen-1.6.0.design.md) | Verbesserungen für 1.6.0: Serienordner neu gruppieren mit Rückgängig, 41 Sprachen, Umlaute im Filter, Ordner öffnen, Threads bis 16, ruhigerer Einstellungsdialog – Auftrag steht im Design-Dokument | 004, 007, 009, 021 | L | ✅ 28.12.2026 (echtes Unraid/shfs und NAS nicht geprüft; Übersetzungen von keinem Muttersprachler gelesen) |
| 023 | [023-serien-zusammenlegen.design.md](done/023-serien-zusammenlegen.design.md) | Server: Ordner derselben Serie zusammenlegen, Serie von Hand geben, leere Ordner beim Gruppieren automatisch löschen, Rückgängig auch für Bücher; ein Serienschlüssel für Einsortieren und Serienansicht – Auftrag steht im Design-Dokument | 011, 021, 022 | M | ✅ 31.12.2026 (an einer Kopie der Ordnerstruktur; Docker, NAS und Muttersprachler nicht geprüft) |

001–019 und 021–023 sind umgesetzt (Stand 31.12.2026), 020 ist zum Teil offen.

## Weitere Aufträge (keine Features der App)

| Auftrag | Inhalt | Ergebnis |
|---|---|---|
| [014-distribution.md](done/014-distribution.md) | Meta-Prompt für einen Browser-Agenten: Comic Commander bei Paketmanagern und Verzeichnissen eintragen | ✅ `distribution/` (`browser-agent-prompt.md`, Manifeste, `listing.md`, Bericht) |
| [015-comic-commander-youtube-trailer-prompt.md](done/015-comic-commander-youtube-trailer-prompt.md) | 60-Sekunden-Trailer für YouTube | ✅ außerhalb dieses Repos (`videoserien/series/comiccommander`); das Titelbild im README stammt daher |
| [017-unraid-community-apps.md](done/017-unraid-community-apps.md) | Eintrag in Unraids Community Apps vorbereiten: Vorlagen-Repo, Screenshots, Doku auf den Stand des veröffentlichten Images | ✅ 23.12.2026: [`krocon/unraid-templates`](https://github.com/krocon/unraid-templates); von Marc eingereicht und angenommen; offen: Rest der Abnahme (`docs/unraid.md`) |

## Folge-Ideen (noch ohne Prompt)

- Ordner-Überwachung der offenen Kategorie (in 002 verschoben, E8).
- Leser: Doppelseiten (005 E3), Miniaturleiste (005 E13).
- Serien-Heuristik mit Marcs echter Namensliste nachschärfen (011, Katalog `book-info.cases.json`); ComicInfo auch
  aus PDF-Metadaten (Title/Author); „Im Finder zeigen“ für Ordnerkacheln (neuer Command, 011 E6).
- Kürzel-Editor (008 E2; in 009 nicht umgesetzt) und ein Hilfe-Menü auf macOS mit Link auf das Repo.
- Regal: Hefte ohne Buchrücken wie die Zeitschriften in `view.png` (015 E5).
- Lesefortschritt synchronisieren (z. B. über eine Datei im Kategorie-Ordner) – nur nach Entscheidung zu legacy §10.2.
- Server (016, aus dem Review): Zeitlimit für hängende Downloads und Ereignisströme, Anteil je Client an den
  Grenzen, Sperre nach falschen Passwörtern, Warteschlange der Ströme nach Bytes; außerdem Benutzerkonten, OPDS.
- Dialog „Generate thumbnails“: Fokus geht nach dem Ende des Laufs verloren, `Esc` schließt dann nicht (auch Desktop).
- Einstellungen (009): eigene Farbschemata bearbeiten (E2), Ansichtszustand je Kategorie zwischen Geräten teilen.
- Duplikate (010): endgültig löschen (E9; in einen Ordner verschieben: 018), Suche über mehrere Kategorien
  (E4), gedrehte Seiten als ähnlich erkennen; die Regel „kein Kopie-Name“ kennt nur „copy“ und „Kopie“, nicht „kopi“,
  „kopia“, „copie“ … der übrigen Sprachen (022).
- Release (012): Auto-Update nach der Signierung (E2), ein Fenster statt zwei bei „Öffnen mit“ unter Windows/Linux
  (Single-Instance), Build ohne RAR für Paketquellen mit reinen OSI-Lizenzen.
- Einsortieren (021): auch in der Desktop-App; zu große Serienordner teilen; Haufen in tieferen Ordnern erkennen; Feld für
  `CC_IMPORT_DIR` in der Unraid-Vorlage (`krocon/unraid-templates`).
- Messung mit Marcs echter Sammlung (013, `docs/feature-parity.md`).
