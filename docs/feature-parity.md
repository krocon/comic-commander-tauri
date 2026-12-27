# Feature-Parität mit comiccommander

> Prompt 013 · Stand 07.12.2026 · Vorlage: [`legacy-analysis.md`](legacy-analysis.md) („legacy §N“).
> Jede Funktion des alten Comic-Servers ist hier **vorhanden** (✅), **bewusst geändert** (🟡) oder **bewusst
> weggelassen** (➖); ❌ = fehlt noch. Belege sind Tests (`datei::test` bzw. `datei.spec.ts › Name`) oder ein
> Ende-zu-Ende-Schritt aus dem Design-Dokument des genannten Prompts (`prompts/done/NNN-*.design.md`).

Ergebnis: **keine ❌-Zeile.** Was die Vorlage konnte, kann die Neuauflage – als Desktop-App und (seit 016) wieder
als Server. Die Abweichungen folgen den sieben Lücken aus legacy §10 und sind je Zeile begründet.

## §2 Konfiguration

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| Kategorien mit `baseDir`, `bookExtensions`, `title`, `icon`, `thumbsDims[]`, `dimIndex`, `initialFilter` | ✅ | dasselbe Modell in `categories.json` (App-Config) | `categories::tests::save_and_load_round_trip`, `save_fills_defaults_ids_and_title` |
| Konfiguration nur beim Serverstart gelesen | 🟡 | zur Laufzeit im Dialog „Manage categories“ anlegen, ändern, sortieren, löschen – ein Neustart für eine neue Kategorie war die Schwäche der Vorlage | `categories-dialog.spec.ts`, 002 E2E |
| Alte `config.json` weiterverwenden | ✅ | Import mit Vorschau (fehlende Ordner, Duplikate, nicht unterstützte Typen) | `legacy_import::tests::imports_marcs_config` (Marcs Struktur als Fixture) |
| Icon je Kategorie (Material-Name) | 🟡 | Font Awesome 4.5 (kein Material im Projekt); der Import übersetzt die Namen | `legacy_import::map_material_icon` + Test |
| `apiUrl` je Kategorie | ➖ | entfällt: Kategorien haben Ids, keine URLs | – |
| `port`, `CONFIG_PATH`/`CONFIG_URL`, Varianten je OS | 🟡 | Desktop: nichts davon nötig. Server-Modus (016): `CC_PORT`, `CC_CONFIG_DIR`, `CC_LIBRARY_ROOTS` … | `server/src/config.rs` Tests, `docker/smoke-test.sh` |
| `tempDir` | ➖ | kein Entpacken ganzer Bücher mehr (§7); der Seiten-Cache liegt im App-Cache und ist begrenzt | `reader::page_cache::tests::twenty_books_stay_bounded_open_ones_kept` |
| Client merkt `selectedCategoryIndex`, `scrollOffset` | ✅ | aktive Kategorie in `categories.json`, Ansichtszustand je Kategorie (Filter, Größe, Sortierung, Position) | `grid.store.spec.ts › remembers its state per category and restores it` |
| Endungen je Kategorie verschieden (Comics / nur PDF) | ✅ | je Kategorie wählbar | `scan::tests::only_the_extensions_of_the_category` |

## §3 Kategorie scannen

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| Rekursiver Scan nach Endungen | ✅ | in Rust, abbrechbar, bis 500 000 Bücher | `scan::tests::finds_books_recursively_in_natural_order` |
| Endung exakt mit Groß-/Kleinschreibung | 🟡 | ohne Groß-/Kleinschreibung (`.CBZ` = `.cbz`) – auf macOS/Windows ohnehin dasselbe | `scan::tests::matches_extensions_case_insensitive` |
| Sortierung nach Code-Points | 🟡 | **natürlich** (`Band 2` vor `Band 10`), Umlaute in NFC und NFD gleich – legacy §10.5 | `scan::tests::natural_order`, `unicode_nfc_and_nfd` |
| Symlinks werden aufgelöst (ohne Zyklusschutz) | 🟡 | Datei-Links ja, **Ordner-Links nie** (gezählt und gemeldet) – legacy §10.1; im Server-Modus keine Links aus der Bibliothek hinaus | `scan` Symlink-Tests, `app::tests::a_book_link_out_of_the_library_is_neither_listed_nor_served` |
| Nicht lesbare Ordner überspringen | ✅ | gezählt, in der Statuszeile genannt | `category-view.spec.ts` (Statuszeile), `ScanStats.unreadable_dirs` |
| Cache `files.json` **im Comic-Ordner**, stale-while-revalidate, geteilter Scan, atomar, kaputt → neu | 🟡 | gleiches Verhalten, aber Cache im **App-Cache** – legacy §10.2 | `scan_hub::tests::first_scan_then_cached_with_diff`, `second_opener_joins_the_running_scan`, `scan_cache::tests::other_version_and_broken_files_count_as_missing` |
| Ordner nicht erreichbar | ✅ (neu) | der letzte Stand bleibt sichtbar, Hinweis statt Fehler | `scan_hub::tests::missing_folder_with_and_without_cache` |

## §4 Cover und Thumbnails

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| Cover-Wahl: `cover.` im Namen, dann flachere Ebene, dann Name | ✅ | gleiche Regel, Name natürlich sortiert | `cover::choose::tests::cover_named_file_wins_even_deep`, `flatter_before_deeper_then_natural` |
| Bilder `jpg`, `jpeg`, `png`, `webp` | ✅ | dazu GIF, BMP nach Inhalt erkannt | `cover::choose::tests::junk_is_never_the_cover`, `cover::image` Tests |
| Archive über `7z`/`unar`/`node-unrar-js`, Timeout 30 s, kein Passwort | 🟡 | **alles in Rust**, kein externes Programm – legacy §10.3; Format nach Inhalt (CBR, das ZIP ist), Zeit- und Größengrenzen, verschlüsselt = Fehler | `book::tests` (ZIP, RAR4/5, 7z, TAR, Bomben, Zip-Slip, verschlüsselt) |
| CB7, CBT, PDF | ✅ (neu) | legacy §10.6 | `book::tests`, `pdf::tests::pages_and_sizes` |
| Thumbnail `fit: inside`, ohne Vergrößern, JPEG 80 | ✅ | gleiche Regel | `cover::tests::makes_caches_and_serves_thumbnails` |
| Ablage **neben dem Buch** (`Band.jpg`, `Band_xl.jpg`) | 🟡 | App-Cache (begrenzt, einstellbar); neben das Buch nur auf Wunsch (Einstellung, nie der Server) – legacy §10.2 | `app::tests::covers_are_written_next_to_the_books_only_when_asked_and_never_by_a_server` |
| Vorhandene Sidecars in vier Schritten suchen (inkl. `.Panels/thumbnails`) | ✅ | gleiche Reihenfolge; abschaltbar | `cover::sidecar::tests::order_and_suffix_like_the_old_app`, `app::tests::old_sidecars_are_used_only_while_the_setting_says_so` |
| `empty.gif`, „Thumbnail fehlt“ merken | 🟡 | Platzhalter mit Format-Kürzel, Fehler je Sitzung gemerkt, erneuter Versuch nach Zeit | `cover-retries.spec.ts`, `cover::tests::failures_get_a_status_and_are_remembered` |

## §5 Thumbnails erzeugen

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| Fehlende zählen, dann 4 parallel, ein Lauf zur Zeit | ✅ | min(4, Kerne − 1) Threads (einstellbar), niedrige Priorität | `app::tests::a_running_thumbnail_job_can_be_joined`, `thumbs-job.store.spec.ts › counts, runs and finishes` |
| Eine oder alle Kategorien | ✅ | Auswahl im Dialog | `generate-thumbs-dialog.spec.ts › all categories, cancel, and a refused start` |
| Fortschritt per SSE: gesamt, verarbeitet, Datei, Fehler, übersprungen, Zeit, Restzeit | ✅ | Ereignisse (Channel bzw. Ereignisstrom), Restzeit linear | `job-time.spec.ts › estimates the time left linearly, not too early` |
| Abschlussmeldung „N thumbnails were generated“ | ✅ | wörtlich (Deutsch: „N Thumbnails wurden erzeugt.“) | `generate-thumbs-dialog.spec.ts › starts for the active category, shows progress, pause and the result` |
| – | ✅ (neu) | Pause, Abbruch (ganze Dateien bleiben, nächster Lauf setzt fort), Fehlerliste, automatisch nach dem Scan (Einstellung) | `jobs::thumbs::tests::cancel_leaves_whole_files_and_a_new_run_goes_on`, `category-view.spec.ts › makes the missing covers after a scan …` |

## §6 Übersicht

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| GuiExpert Cover-Grid, randlos, Breite folgt dem Fenster | ✅ | `TableSignalComponent`, Renderer ohne Angular | `grid-math.spec.ts`, `cover-renderer.spec.ts`, 004 E2E |
| Thumb-Größe wählbar, je Kategorie gemerkt | ✅ | dazu `Ctrl/⌘ +/−` | `grid.store.spec.ts › orders, sizes and moves the cursor` |
| Filter `+muss -nicht wort`, entprellt, je Kategorie gemerkt, „gefiltert / gesamt“ | ✅ | gleiche Syntax (Katalog aus der Vorlage), dazu `series:`, `year:`, `writer:`, `publisher:` und Wortfolgen in `'…'`/`"…"` | `filter-logic.spec.ts` + `filter-logic.cases.json` |
| Filterfeld unten | 🟡 | oben in der schwebenden Toolbar (Zielbild 004) | 004 E2E |
| Serie filtern (`extractSeriesFilter`) | ✅ | gleiche Heuristik, ComicInfo hat Vorrang | `book-info.spec.ts`, `grid.store.spec.ts › filters the series and runs the actions by ids` |
| Klick aufs Cover → Overlay: View, Download, Filter Series, Cancel | 🟡 | Klick/Enter liest; Aktionsmenü (Rechtsklick, Menütaste): Lesen, Standard-App, im Finder zeigen, Serie filtern, Pfad kopieren – im Browser „Download“ | `book-menu.spec.ts` |
| „Nach oben“ / „nach unten“ | ✅ | Knöpfe + `Home`/`End` | Aktionen `view.toTop`/`view.toBottom`, 004 E2E |
| Toolbar wird beim Scrollen transparent | 🟡 | Toolbar schwebt durchscheinend über dem Raster | 004 E2E |
| Scrollposition in der URL (zurück aus dem Leser an dieselbe Stelle) | 🟡 | der Leser liegt über der Ansicht, die Position bleibt; über Neustarts im Ansichtszustand | `grid.store.spec.ts › remembers its state …`, 005 E2E |
| – | ✅ (neu) | Tastatur und Screenreader (legacy §10.7), Serien- und Ordneransicht, Regal, Lesefortschritt am Cover | 004, 011, 015 |

## §7 Leser

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| Buch nach `tempDir` entpacken, Seiten als Dateien, Polling | 🟡 | Seiten **direkt aus dem Buch** (ZIP, TAR, nicht-solides RAR); 7z/solides RAR einmal in den begrenzten App-Cache – legacy §10.4 | `reader::tests::direct_books_serve_pages_in_natural_order`, `solid_books_are_unpacked_once_into_the_cache` |
| Nur JPG-Seiten | 🟡 | alle Bildformate, feindliche Seiten werden nicht roh ausgeliefert | `reader::tests::hostile_pages_are_not_served_as_they_are` |
| Temp-Ordner nie aufgeräumt | 🟡 | Seiten-Cache begrenzt, offene Bücher bleiben; „Cache leeren“ | `page_cache` Tests, `app::tests::the_caches_are_measured_and_emptied` |
| Einzelseite / fortlaufend (`S`), gemerkt | ✅ | gemerkt in den Einstellungen | `reader.spec.ts › switches to the continuous mode and back`, `reader.store.spec.ts › remembers the settings …` |
| Breite / Höhe (`W`) | ✅ | dazu Seite einpassen, volle Größe, freier Zoom, Drehen (014) | `reader-logic.spec.ts › fits width, height, page and full size` |
| Klick linkes / rechtes Drittel | ✅ | | `reader-logic.spec.ts › thirds` |
| Hohe Seite erst bildschirmweise scrollen, dann blättern | ✅ | | `reader-logic.spec.ts › scrolls a high page one screen at a time` |
| Tasten `←`/`↑`/`b`, `→`/`↓`/`n`, mit `Meta` Anfang/Ende, `s`, `w` | ✅ | dieselben, dazu `Space`, `PageUp/Down`, `Home/End` – alles über Aktionen und Keymaps | `keymap.base.json`, `reader.spec.ts › turns pages with the keys, mirrored for manga` |
| Wischen horizontal | ✅ | | `reader-logic.spec.ts › swipes horizontally only` |
| Seite in der URL (`?page=`) | 🟡 | Lesestand je Buch in `reading-state.json` (übersteht Neustarts), Balken am Cover | `reading_state::tests::set_save_load_round_trip` |
| „Zurück zur Übersicht“ | ✅ | `Esc` / Knopf | `reader.spec.ts › goes to the next book and back to the grid` |
| – | ✅ (neu) | PDF, Manga-Richtung, nächstes/voriges Buch, Vollbild, Vorausladen, „Öffnen mit“ aus dem System | 005, 006, 012 E1 |

## §8 Duplikate

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| SHA-256 je Datei → gleiche Dateien | ✅ | Größe → SHA-256 über Kopf/Ende, voller Bytevergleich vor dem Aufräumen, Hardlinks als eine Einheit | `duplicates::tests::the_same_bytes_under_other_names_are_a_group`, `a_hard_link_is_the_same_file_not_a_copy` |
| TODO der Vorlage: „doppelte Files löschen (cbt/cbz -01/-1)“ | ✅ (neu) | dasselbe Buch in anderem Format (pHash der ersten Seiten) oder mit anderem Namen (`-01`/`-1`), Vergleich mit Covern, Papierkorb nach Prüfung je Datei – nur in der Desktop-App | `duplicates::tests::the_same_pages_in_another_container_are_similar`, `a_pdf_of_the_same_pages_is_similar_to_the_archive`, `volumes_of_a_series_are_no_duplicates`, `equal_names_are_a_suggestion`; `jobs::dedupe::tests::only_named_and_checked_copies_go_to_the_trash`, `a_changed_book_to_keep_stops_its_group`; `dup-rules.spec.ts`, `duplicates.spec.ts` |

## §9 Oberfläche allgemein

| Funktion der Vorlage | Status | Neuauflage | Beleg |
|---|---|---|---|
| Angular Material | ➖ | kein UI-Framework: CSS mit Tokens, Font Awesome | `CLAUDE.md` §4 |
| Dunkles Theme als Default | ✅ | dunkel ist Default; dazu hell, System, Papier, Tusche | `theme.spec.ts` |
| Menü: Kategorien, „Generate Thumbs…“ | ✅ | Kategorie-Menü + Menüleiste (macOS nativ), Befehlspalette | `menus.spec.ts`, `menu-model.spec.ts` |
| Welcome-Seite mit Kategorie-Knöpfen und Version | 🟡 | die App öffnet die zuletzt benutzte Kategorie; ohne Kategorie ein Erststart mit „Create category…“; Version in „About“ | `category-view.spec.ts › first start: offers ~/Comics, create and import` |
| „The free comic server!“ – HTTP-Server, Browser als Oberfläche | ✅ | Desktop-App **und** Server-Modus (Docker, Unraid) aus demselben Kern | 016, `docker/smoke-test.sh` |
| Englische Oberfläche | ✅ | Englisch und Deutsch, umschaltbar | `catalogs.spec.ts` |

## Bewusst weggelassen (➖) – Zusammenfassung

- `apiUrl` und `tempDir` der Konfiguration, Angular Material: Folgen der neuen Architektur, kein Funktionsverlust.
- Externe Programme (`unar`, `7z`): ersetzt, nicht weggelassen – die Formate werden alle gelesen.

## Ende-zu-Ende mit der echten Sammlung

**Offen.** Marcs Sammlung (`…/_done/comics.nosync`, `…/_done/ct Make`) war am 07.12.2026 auf dem Mac nicht
eingehängt; Messwerte mit ihr (Scan, erstes Grid, Thumbnails je 1 000 Bücher) fehlen deshalb weiter. Die
vorhandenen Messungen in `docs/architecture.md` („Messungen“) stammen aus erzeugten Sammlungen und den
Test-Comics (`docs/test-comics/`). Nachholen – nur lesend, der Server schreibt nie in die Bibliothek:

```bash
pnpm build && pnpm server:build
CC_CONFIG_DIR="$TMPDIR/cc-mess" CC_WEB_DIR="$PWD/dist/comic-commander-tauri/browser" \
CC_LIBRARY_ROOTS="/Pfad/zur/Sammlung" src-tauri/target/release/comic-commander-server
# Browser: http://127.0.0.1:8080 → Kategorie anlegen → Zeiten aus Statuszeile und „Generate thumbnails…“
```

## Offene Punkte → Prompts

Aus dem Abgleich ergibt sich **kein** fehlendes Feature der Vorlage und damit kein neuer Pflicht-Prompt. Was
über die Vorlage hinaus offen ist, steht als Folge-Idee im Index (`prompts/README.md`): Ordner-Überwachung,
Doppelseiten und Miniaturleiste im Leser, Kürzel-Editor, Lesefortschritt zwischen Geräten, Server (Zeitlimits,
Benutzerkonten, OPDS), Auto-Update nach der Signierung.
