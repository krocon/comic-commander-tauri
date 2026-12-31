# Architektur – Comic Commander (Tauri)

> Überblick, Entscheidungen und Abhängigkeiten. Regeln für die Arbeit am Code: `CLAUDE.md` §4.
> Architektur-Vorbild: `files-and-folders-tauri` (gleicher Autor, MIT) – Abweichungen stehen hier unter
> „Entscheidungen“.

## Überblick

```
┌──────────────────────────── WebView (Angular 22, zoneless, Signals) ───────────────────────────┐
│ features/*  Komponenten (OnPush) + Stores: CategoriesStore (Root), CategoryStore (je Ansicht)  │
│ core/*      Fassaden CategoriesApi, ScanApi, CoversApi, BooksApi, AboutApi ── einzige Stelle   │
│             mit invoke(): core/backend/call.ts; Channel in ScanApi; Cover-URLs in CoversApi    │
│ testing/    Fakes der Fassaden für Vitest                                                      │
└───────────────┬───────────────────────────────────────────────────────┬────────────────────────┘
                │ invoke (JSON, camelCase) + Channel<ScanEvent>          │ <img src="cccover://…">
┌───────────────▼────────────── Rust (Tauri 2) ─────────────────────────▼────────────────────────┐
│ commands.rs   dünn: validieren, spawn_blocking, FsError; AppState (Kategorien, ScanHub)        │
│ categories.rs categories.json (sanitize, Ids)   legacy_import.rs  alte config.json → Vorschau │
│ scan.rs       Walk (rein)   scan_cache.rs  App-Cache + Diff   scan_hub.rs  ein Scan je Ziel    │
│ model.rs ↔ core/scan/scan.models.ts   categories.rs ↔ core/categories/categories.models.ts     │
│ error.rs ↔ core/errors/fs-error.ts    book_registry.rs  Buch-Ids der Scans → Pfade             │
│ book/   ZIP/RAR/7z/TAR nach Inhalt, Liste + ein Eintrag mit Grenzen (RAR: unrar-ng-sys, FFI)   │
│ cover/  Wahl, Decoder, Sidecars, Plattencache, LIFO-Pool, Schema cccover                        │
│ reader/ Sitzungen (Token), Seiten direkt oder entpackt, Schema ccpage   reading_state.rs (005)  │
│ pdf/    hayro: Seiten, Schnellweg eingebettete JPEGs, Render-Threads (006)                       │
│ comic_info.rs  ComicInfo.xml finden + lesen (quick-xml, Grenzen), Phase `meta` im ScanHub (011)  │
└────────────────────────────────────────────────────────────────────────────────────────────────┘
 Dateien:  <app config>/categories.json        <app cache>/scans/<fnv64(baseDir+Endungen)>.json (+ ComicInfo, 011)
           <app cache>/covers/<xx>/<fnv64(Pfad, Größe, mtime, B×H)>.jpg
           <app cache>/pages/<fnv64(Pfad, Größe, mtime)>/00000.img … complete.json     (005, 1 GiB)
           <app config>/reading-state.json                                              (005)
```

- **Die Desktop-App hat keinen HTTP-Server** (anders als die Vorlage, legacy §1): Daten über Tauri-Commands, lange
  Läufe mit `tauri::ipc::Channel`, Bilder (Cover, Seiten) über ein eigenes, asynchrones URI-Schema mit Tokens (ab
  Prompt 003).
- **Ein Kern, zwei Hüllen** (016): was die App tut, steht in `app.rs` (`AppCore`, ohne Tauri). Darum liegen die
  Tauri-Commands der Desktop-App (`commands.rs`, Feature `desktop`) und der fensterlose HTTP-Server für ein NAS
  (Crate `src-tauri/server/`, Docker/Unraid) – dieselben Commands, dasselbe Frontend im Browser. Betrieb:
  `docs/server.md`, `docs/unraid.md`.

```
 Desktop-App (Feature `desktop`)                     Server (Crate comic-commander-server, ohne Tauri/WebKit)
 WebView ── invoke / Channel ──▶ commands.rs ─┐   ┌─ api.rs ◀── POST /api/<command> (+ Ereignisstrom) ── Browser
 <img cccover:// ccpage://> ──▶ URI-Schemata ─┤   ├─ images.rs ◀── GET /cover/… /page/… /download/…
                                              ▼   ▼     guard.rs: Host · Herkunft · Passwort · CSP
                                      app.rs  AppCore  (Kategorien, ScanHub, Registry, Cover, Leser, Jobs)
```
- Das Frontend kennt **keine Dateisystemlogik**: Pfade sind opake Strings aus Rust.
- **Nichts in den Comic-Ordnern**: Konfiguration im App-Config-, Scan-Ergebnisse im App-Cache-Ordner
  (macOS `~/Library/Application Support/…` bzw. `~/Library/Caches/io.github.krocon.comiccommander`).

## Entscheidungen

| Nr. | Entscheidung | Begründung | Prompt |
|---|---|---|---|
| A1 | Tauri 2 + Angular 22 (zoneless, Signals, Standalone, OnPush) + Rust, Struktur wie files-and-folders-tauri | gleiche Werkzeuge, Code und Rezepte wiederverwendbar | 001 |
| A2 | Kein Tauri-Plugin mit breitem Dateisystem-/Shell-Zugriff; jede Fähigkeit als schmaler Command | Sicherheit, Prüfbarkeit | 001 |
| A3 | Commands nie synchron (`async fn`), Test `commands::command_rules` | synchrone Commands laufen auf dem Main-Thread (files-and-folders 029 E11) | 001 |
| A4 | Scan überspringt versteckte Einträge und `._*`; Ordner-Symlinks nie, Datei-Symlinks ja (002 E2) | Zyklen (legacy §10.1), `.Panels`-Sidecars sind keine Bücher | 001, 002 |
| A5 | Natürliche Sortierung: Rust `scan::natural_cmp` nur für deterministischen Cache; Anzeige im Frontend mit `Intl.Collator` (numeric, base) | `Band 2` vor `Band 10`; NFC = NFD (002 E6) | 001, 002 |
| A6 | ~~Skelett-Liste rendert höchstens 500 Zeilen~~ → ersetzt durch das Cover-Grid (A23) | – | 001, 004 |
| A7 | Dev-Server auf Port **1430** (files-and-folders: 1420) | beide Apps parallel entwickeln | 001 |
| A8 | `BookFormat` = Containerart nach Endung (`.zip` → `cbz` …); Inhalt prüft der Leser (003) | „falsche“ Endungen (8 × CBR = ZIP bei Marc) | 001, 002 |
| A9 | **Kategorien** wie die Vorlage (`baseDir`, `bookExtensions` je Kategorie, `title`, `icon`, `thumbsDims`, `dimIndex`, `initialFilter` + `id`), zur Laufzeit verwaltet | Marcs Konfiguration: „Comics“ (`.cbz/.cbr`) und „Make“ (`.pdf`) | 002 E10 |
| A10 | Endungen je Kategorie aus der Liste lesbarer Formate (`.cbz .cbr .cb7 .cbt .pdf .zip .rar .7z .tar`), ohne Groß-/Kleinschreibung | Vorlage verglich exakt und erlaubte Unlesbares | 002 E3 |
| A11 | Ordner-/Dateidialog über die **Rust-API** von `tauri-plugin-dialog`; keine `dialog:`-Capability | die WebView kann keine Dialoge öffnen, Pfade gehen durch `validate_input_path` | 002 E1 |
| A12 | Scan-Cache als JSON je Ziel (`baseDir` + Endungen) im App-Cache; stale-while-revalidate; nur vollständige Scans schreiben; `save_categories` räumt Caches entfernter Ziele weg | Messung unten; legacy §3/§10.2 | 002 E5 |
| A13 | `ScanHub`: ein Scan je Ziel auf eigenem Thread, max. 4 parallel, späte Öffner hängen sich an (bekommen die bisherigen Bücher als ein Batch); Wechsel der Kategorie bricht nicht ab | legacy §3 `runningScansPromises`; Cache wird trotzdem fertig | 002 E9 |
| A14 | Import der alten `config.json`: Vorschau mit Hinweisen, gespeichert wird erst nach Bestätigung; Material-Icons → Font Awesome | nichts ohne Bestätigung ändern; Marcs zwei Kategorien in einem Schritt | 002 E7, E4 |
| A15 | Font Awesome 4.5.0 (nur `woff2`) wie files-and-folders | einheitlich, Lizenz geprüft | 002 E4 |
| A16 | Ordner-Überwachung verschoben; Neu-Scan beim Öffnen + `Mod+R` | Netzlaufwerke melden Änderungen unzuverlässig | 002 E8 |
| A17 | Cover über das asynchrone URI-Schema **`cccover`**, Pfad `/<Kategorie-Id>.<Buch-Id>.<dimIndex>?v=<mtime>`; die Buch-Id (`fnv64(Pfad)`) kommt aus dem Scan, `BookRegistry` kennt nur gelistete Bücher – kein Vorab-`invoke`, kein Pfad in der URL | kein Base64 über IPC, nichts außerhalb der Kategorien auslieferbar | 003 E1 |
| A18 | Containerart nach **Inhalt** (Magic Bytes); ZIP `zip`, TAR `tar`, 7z `sevenz-rust2` hinter fnfs fail-closed Header-Prüfung, RAR über UnRAR (`unrar-ng-sys`, einziges `unsafe`); Grenzen: 200 000 Einträge, ZIP-Verzeichnis ≤ 64 MiB (vor dem Parsen geprüft), 64 MiB je Eintrag, Wörterbuch ≤ 256 MiB, ≤ 512 MiB vor der Titelseite überspringen (solid), 20 s je Buch, Bilder ≤ 16 384 px / 64 MP | 8 × CBR = ZIP bei Marc; Bücher sind feindlich | 003 E6, E7 |
| A19 | Titelseite: Bilder ohne versteckte/`__MACOSX`; `cover.` im Namen → weniger Ordnerebenen → natürliche Reihenfolge | Vorlage + natürliche Sortierung | 003 E8 |
| A20 | Alte Sidecars (`Band.jpg`, `Band_xl.jpg` …) werden **gelesen**, nie geschrieben; erzeugte Cover als JPEG q80 im App-Cache (Grenze 2 GiB, älteste zuerst weg); bleibende Fehler (kein Bild, kaputt, verschlüsselt …) je Sitzung gemerkt, Zeitlimit/I/O nicht | nichts in die Comic-Ordner (legacy §10.2) | 003 E4, E5 |
| A21 | Eigener Cover-Pool: min(4, Kerne − 1) Threads, **LIFO**, gleiche Schlüssel zusammengelegt, > 2 000 wartende → älteste 503 | sichtbare Cover zuerst nach schnellem Scrollen. **Decoder-Plätze** (`cover::image`): 4 in der ganzen App, davon höchstens 3 für Hintergrundarbeit; nur ein Stapellauf mit eingestellten Threads n ≥ 4 bekommt n + 1 (s. A39) | 003 E9, 1.6.0 |
| A22 | Status: 404 kein Bild/unbekannt, 415 Format, 422 kaputt/verschlüsselt/zu groß/Zeitlimit, 503 voll, 500 Panik; 200 mit `immutable`, sonst `no-store` | Frontend zeigt bei Fehler das Format-Kürzel und fragt nach 2 s/4 s noch zweimal (`&retry=n`) | 003 E10 |
| A23 | **Cover-Grid**: GuiExpert `CoverGridTableModel`, einmal gebaut, Daten über `bodyModel.items`; Renderer ohne Angular (`.cc-cover`, global gestylt); randlos: `cols = floor(B / Stufe)`, Coverbreite `floor(B / cols)`; Toolbar schwebt (`GRID_TOP` = `firstRowPaddingTop` = 56 px) | Zielbild (Marcs Screenshot), 50 000 Bücher flüssig | 004 E6 |
| A24 | Eigener Cursor im `GridStore` (Buch-Id), Tastatur im Capture-Listener des Grids, Table-Shortcuts aus; Screenreader über Live-Region | Das Fokusmodell der Table folgt nur Klick und Tab und nannte in `aria-activedescendant` die falsche Zelle → abgeschaltet (`getFocusModel: () => undefined`) | 004 E7, E8 |
| A25 | Filter/Sortierung/Größe im `GridStore` (rein: `filter-logic`, `series-filter`, `grid-math`, `sortBooksBy`); Ansichtszustand je Kategorie in `localStorage` (`cc.view.<id>`, v1), Position als Buch-Ids | Pixel stimmen nach Größenwechsel nicht; Einstellungen ziehen in 009 nach Rust | 004 E4, E9, E10 |
| A26 | Bücher außerhalb der App nur über Kategorie-Id + Buch-Id (`open_book_external`, `reveal_book`); Pfad aus der `BookRegistry`; Dateimanager per Argument-Array (`/usr/bin/open -R`, `explorer.exe /select,`, D-Bus `ShowItems`) – enge Ausnahme von „keine externen Programme“ | kein Pfad aus der WebView | 004 E5 |
| A28 | **Leser-Seiten hybrid**: ZIP/TAR/nicht-solides RAR je Seite direkt aus dem Buch; 7z und solides RAR einmal sequentiell (`book::read_many`) in den App-Cache `pages/` entpackt (≤ 2 GiB/Buch, Cache 1 GiB, älteste Bücher zuerst weg, offene nie); Anfragen warten auf ihre Seite | Seite *n* eines soliden Buchs kostet sonst das Dekodieren von 1…*n*; legacy §10.4 | 005 E1 |
| A29 | Schema **`ccpage`** `/<token>.<seite>.<breite>`; Token aus `open_book`, gilt bis `close_book` (≤ 4 offene Bücher); nur erkannte Bildtypen (Magic), `nosniff`; ≤ 4 Seiten in Arbeit, > 16 wartend → 503; LRU 64 MiB | kein Pfad aus der WebView, kein HTML/SVG aus feindlichen Büchern | 005 E7, E8 |
| A30 | Original-Bytes, solange das Bild ≤ 1,25 × Zielbreite (Stufen 1024…4096 aus `max(B, H) × dpr`); sonst Rust skaliert (JPEG q90, gleiche Decoder-Plätze wie Cover); > 64 MP → 422 | Speicher bei 6000-px-Scans, HiDPI | 005 E2 |
| A31 | Lesestand in `reading-state.json` (App-Config, ≤ 5 000 Bücher, Schlüssel Buch-Id), nur für Bücher der Registry; Balken am Cover | nichts in die Comic-Ordner | 005 E5 |
| A32 | Leser als Ebene über der montierten Kategorie-Ansicht (`inert`), Zustand im Root-`ReaderService` statt Router; Tasten über den Kontext `reader` des Dispatchers (seit 008, A41) | Zurück ohne Wiederherstellen; Desktop ohne URL | 005 E6 |
| A33 | Vollbild über den Command `toggle_fullscreen` statt einer Window-Capability | keine neue Berechtigung der WebView | 005 E11 |
| A34 | **PDF mit `hayro`** (reines Rust, kein FFI, Apache-2.0/MIT): Cover = Seite 1, Leser = Seiten in Zielbreite; das geparste PDF bleibt in der Sitzung | MuPDF AGPL, PDFium bräuchte je OS eine C++-Bibliothek + Isolierung; Probe: 72 ms je Scan-Seite, 26 ms Vektor (Release) | 006 E1, E5 |
| A35 | **Schnellweg Scan-PDF**: Seite = genau ein `DCTDecode`-Bild (RGB/Grau/ICC 1–3, ohne Maske/Drehung, ≥ 90 % der Seite) → die JPEG-Bytes selbst | volle Qualität, kein Rendern; CMYK-JPEGs zeigen Browser falsch | 006 E2 |
| A36 | Rendern auf 2 eigenen Threads (64 MiB Stack, `catch_unwind`), ≤ 16 wartend (sonst 503), 20 s Wartezeit; Grenzen: Datei ≤ 1 GiB, ≤ 10 000 Seiten, Bild ≤ 16 384 px / 64 MP | hayro ist nicht abbrechbar; tiefe Verschachtelung | 006 E3 |
| A37 | **PDF-Vorprüfung** (`pdf/guard.rs`): vor hayro wird jeder Stream durch seine erweiternden Filter (Flate, LZW, RunLength, Hex, A85) mit ≤ 256 MiB je Schicht entpackt; Bild-XObjects ≤ 64 MP (auch der JPEG-Kopf); sonst `archive_too_large`. Ergebnis je Datei (Pfad, Größe, mtime) gemerkt | hayro entpackt ohne Grenze, OOM bricht den Prozess ab | 006 Review #1 |
| A38 | **Job-Engine schlank** (`jobs/`): ein Lauf je Art (`JobHub`, `job_running`), `Control` (Abbruch, Pause, Zeit ohne Pausen), `Reporter` ≤ 10 Ereignisse/s; Fortschritt über `Channel<JobEvent>` | Duplikate (010), Cache leeren folgen; keine Warteschlange nötig | 007 E1 |
| A39 | **Thumbnails im Stapel** nur auf Knopfdruck: Bücher aus dem Scan-Cache (sonst Walk), alle Größen, vorhanden = Cache oder Sidecar, gemerkte Fehler ohne erneutes Öffnen; eigene Threads mit **niedriger Decoder-Priorität** (ein Platz bleibt für sichtbare Cover): `thumbs.threads` 0 = min(4, Kerne − 1) bei 4 Plätzen; 1–3 ebenso 4 Plätze; n ≥ 4 → n Plätze für den Lauf + 1 (`image::widen`, ein Wächter, der auch nach Abbruch und Panic auf 4 zurückstellt; die Duplikatsuche bleibt bei höchstens 3) | Akku/NAS; Grid bleibt flüssig; Abbruch lässt nur ganze Dateien (`write_atomic`) | 007 E2–E5 |
| A40 | **Aktionen statt Tasten-Handler**: Katalog `action-catalog.ts` (Id, Kontext, `repeat`, `palette`), Handler je Aktion beim `ActionService` (Stapel, `DestroyRef`, `enabled`/`checked` als Signals); Menü, Palette, Kontextmenü und Kürzel zeigen dieselben Aktionen | ein Ort für Kürzel, Zustände, Texte | 008 E1, E9 |
| A41 | **Ein `keydown`-Listener** (`KeyboardDispatcher`): Akkord (`Mod` = ⌘/Ctrl, Shift zählt bei Satzzeichen nicht) → erste Aktion der Kontexte (`reader` › `grid` › `global`); Dialog offen → nichts; Textfelder nur `Mod`-Kürzel; Menüs/Listen/Fokusfalle behalten Element-Handler; Rückfall „Tippen → Filter“. Ein **Gate** im `ActionService` sperrt beim Lesen alles außer `reader.*` und Palette/About/Einstellungen/Beenden (Tasten, Menüs, Palette gleich); Klicks im nativen Menü ruhen bei offenem Dialog. Das WebView-Kontextmenü (Zurück, Neu laden, Untersuchen) ist außer in Textfeldern unterdrückt | keine verstreuten `document:keydown`; WebKitGTK zeigt es sonst bei Shift+F10 über dem Buchmenü | 008 E4–E6 |
| A42 | **Keymaps als JSON** je Kontext (`keymap.base.json` + `keymap.mac.json`/`keymap.other.json`), Override `<app config>/keymap.json` (Rust prüft ≤ 64 KiB, ≤ 500 Aktionen, ≤ 8 Akkorde, Text; die Syntax normalisiert TS) ersetzt die Kürzel einer Aktion | Kürzel-Editor erst mit 009 | 008 E2, E7 |
| A43 | **Ein Menümodell** (`menu-model.ts`, rein): macOS nativ über `set_app_menu` (Rust baut `tauri::menu` auf dem Main-Thread; App-, Bearbeiten-, Fenster-Menü vordefiniert; Klick → Ereignis `menu-action`; Zustände durch entprellten Neuaufbau), Windows/Linux HTML-Menüleiste nach APG (`F10`). Native Kürzel nur mit Modifier oder F-Taste | Menü-Kürzel fingen sonst Pfeile/Leertaste ab; Spec ist feindliche Eingabe (Größe, Tiefe, Ids, Texte) | 008 E8 |
| A44 | **Leser-Zoom**: vier Einpassungen + freier Faktor (`zoom = { mode, factor }`, `custom` = fünfter Modus); eine reine Box-Berechnung (`fitPage`/`layoutPages`) für Einzelseite und fortlaufend; Fit height lässt breite Seiten seitlich scrollen, Fit page zeigt immer die ganze Seite; Full size = 1 Bildpixel je CSS-Pixel, URL-Breite 0. Zielbreite **je Seite** aus der Bildbreite × dpr (Stufen wie A30), beim freien Zoom erst 250 ms nach der letzten Änderung | „ganze Seite“ und „Höhe“ sind verschiedene Wünsche; Doppelseiten und Zoom > 100 % brauchen mehr als `max(B, H)` | 014 E2, E3, E6 |
| A45 | **Drehen per CSS** (`rotate` des Bildes in einer Box mit getauschten Maßen), je Buch im Lesestand (`rotation` 0/90/180/270, `serde(default)`); Blättern/Klicks/Wischen bleiben bildschirmbezogen | keine neue URL-Variante, Cache und Vorausladen bleiben gültig | 014 E5, E8, E9 |
| A46 | **Leser-Toolbar**: dezente Icon-Knöpfe (`.btn.quiet`, Farbe aus `--color-text`), Zoom-Gruppe oder Zoom-Menü (APG) per Container-Query auf `.bar`; blendet nach `BAR_IDLE_MS` aus (`pointer-events: none`) und kommt nur über eine Zone oben (Leiste + 16 px), Fokus oder `T` (fest) zurück; Mauszeiger über der Seite blendet getrennt aus | Comic ohne Ablenkung; Bewegung über der Seite soll nicht jedes Mal die Leiste holen | 014 E10, E11 |
| A47 | **ComicInfo.xml** mit `quick-xml` 0.42 (schon im Baum über `plist`): Eintrag `ComicInfo.xml` ohne Groß-/Kleinschreibung, nicht versteckt/`__MACOSX`, flachster; ≤ 1 MiB, Budget wie Cover (20 s, 512 MiB übersprungen); nur direkte Kinder von `ComicInfo`, Tiefe ≤ 32, keine DTD-Entitäten; ungültig → leer (fail-closed). Felder Series, Number, Volume, Title, Year, Writer, Publisher, PageCount, Manga mit Grenzen | Bücher sind feindlich; ein eigener Parser müsste CDATA/Entitäten/BOM selbst richtig machen | 011 E1 |
| A48 | **Phase `meta` nach `done`** im selben Scan-Thread: nur Bücher ohne Metadaten (`meta: None`), unveränderte übernehmen sie aus dem alten Cache (`carry_meta`); Ereignisse `metaProgress` (≤ 4/s), `meta` (alle 500 ms, ≤ 2000), `metaDone`; Cache alle 10 s und am Ende. Höchstens `MAX_META_PASSES` (1) Phasen gleichzeitig. Ein neuer Öffner bricht die Phase ab und kommt über `queued` (bekommt den finalen Cache, dann neuer Walk; die bisherigen Abonnenten gehen mit, der Rest folgt); bleibende Fehler und Zeitlimit → leer, I/O/Abbruch → nächster Scan. Abbrechbar über `cancel_scan`. Scan-Cache `VERSION = 3`, `BookEntry.meta` geboxt | Cover kommen meist aus Cache/Sidecar und öffnen das Buch nicht; UI ist nach dem Walk sofort fertig | 011 E3 |
| A49 | **Serie/Nummer im Frontend** (`book-info.ts`, rein, Katalog `book-info.cases.json`): ComicInfo feldweise vor dem Namen, sonst Ordnername (Name beginnt mit der Nummer); Schlüssel seit 023: A97 | Heuristik ändern, ohne Caches ungültig zu machen; ersetzt `extractSeriesFilter` | 011 E4, E5 |
| A50 | **Ansichten im selben Cover-Grid**: flach, nach Serie (Gruppe ab 2 Büchern), nach Ordner (`/`-Segmente von `relPath`, nur Anzeige, NFC); Kachel = Buch oder Gruppe (`GridItem`, Ids `s:`/`d:`), Ebene + Breadcrumb im `GridStore`, Leser bekommt die Bücher der Ebene; Ansichtszustand v2 (`view`, `level`) | ein Grid, ein Cursor, eine Tastatur | 011 E2, E6, E7 |
| A51 | **Filter-Felder** `series:`, `year:` (Jahr/Bereich), `writer:`, `publisher:`, Werte in `"…"`, `+`/`-`; unbekannte Felder bleiben Wörter; Sortierung `series` (Band → Nummer numerisch, `1.5`, `12a`, `01-2024`) | abwärts kompatibel zu 004 | 011 E8, E9 |
| A52 | **Manga aus ComicInfo**: `YesAndRightToLeft` → rechts-nach-links; `M` schaltet bei so einem Buch nur dieses Buch (nicht gespeichert), sonst die Einstellung | Einstellung bleibt für alle anderen Bücher richtig | 011 E11 |
| A53 | **Filter beim Öffnen einer Serie**: in der Serienansicht hebt das Öffnen einer Serie den Filter auf (alle Bände), der Filter der Übersicht liegt in `outerFilter` und gilt auf dem Rückweg (Breadcrumb, `Esc`, `up`, Ansicht wechseln) wieder; ein in der Serie getippter Filter verfällt; im Ansichtszustand gespeichert (`outerFilter`, v2 bleibt). Ordneransicht behält den Filter | eine Serie zeigt alle Bände; die Übersicht bleibt, wie sie war | Marc, 23.10.2026 |
| A54 | **Darstellung Regal** (`look: 'grid' \| 'shelf'`, je Kategorie im Ansichtszustand v3) im selben Cover-Grid: Modell-„Cover“ = Zelle (`floor(B / Spalten)` × `20 + Cover + 6 + 16`), das Buch im echten Seitenverhältnis an der Foto-Position in seiner Zelle (`shelf-math.ts`); Maße und Farben aus den iBooks-Fotos, Holz eigene Texturen, Vorlage für Aufbau und Anmutung: Tutorial von Naldz Graphics (<https://naldzgraphics.net/how-to-create-an-ibook/>, Quellen in `src/assets/shelf/README.md`) | Zielbild Marc (Prompt 015); Abgleich `scripts/shelf-compare.py` (ΔE00 ≤ 8, Kanten ± 2 px) | 015 E1, E6–E8 |
| A55 | **Holz unter der Table** (`ShelfBackdrop`, reines DOM) im Scroll-Viewport der Table (öffentlich `getTableScope().scrollViewport`), so hoch wie die Reihen (`shelfHeight`, nie aus `scrollHeight`); scrollt nativ mit, nur Böden am Rand des sichtbaren Teils werden umgesetzt | eine Ebene außerhalb des Viewports lief bei schnellem Mausrad hinterher bzw. ließ unter Software-Rendering Bilder ausfallen (gemessen, Design 015 E2) | 015 E2 |
| A56 | **Holz-Fragmente erzeugt** (`scripts/shelf-slices.py`): Maserung aus der rohen Textur der PSD (Detail/weiches Mittel, Kontrast wie die Fotos) auf den gemessenen Farben, nahtlos überblendet, WebP 2x (≈ 41 KiB); Licht und Schatten als CSS-Verläufe in px (`shelf.css`, Tokens `--shelf-*` für hell und dunkel gleich) | Farben exakt, Maserung echt, jede Breite/Zeilenhöhe | 015 E3, E10 |
| A57 | **Ein Kern, zwei Hüllen**: `app.rs` (`AppCore { Dirs, Options }`) enthält alle Abläufe, die vorher in `commands.rs` standen (Kategorien laden/speichern, Registry, Scan, Leser, Lesestand, Jobs, Cover/Seiten ausliefern) – getestet ohne Tauri; `commands.rs` und der Server übersetzen nur (Channel bzw. Ereignisstrom → Sink, `AppHandle` bzw. Umgebung → Ordner) | beide Hüllen verhalten sich gleich; die Abläufe waren ohne Tauri-App nicht testbar | 016 E3 |
| A58 | **Feature `desktop`** (Default): `tauri`, `tauri-plugin-dialog`, `tauri-build`, `open` sind optional; `src-tauri/Cargo.toml` ist Wurzel eines Workspace mit der Crate `server/` (`comic-commander-server`), die `cc_lib` ohne das Feature nutzt. `opener::open_with_default_app`, `platform/`, `app_menu::apply`, `commands` gibt es nur mit `desktop` | Server ohne WebKit/GTK (142 statt 263 Crates auf macOS); Lockfile, `target/` und Pfade bleiben; die Tauri-CLI baut unverändert nur die Wurzel-Crate | 016 E2 |
| A59 | **HTTP mit `axum` 0.8** auf `tokio`; eigene Annahmeschleife statt `axum::serve` (`hyper` HTTP/1 mit Timer → ein Anfragekopf, der nie endet, fliegt nach 30 s, ebenso der Körper eines Commands (`408`, Review 016 #3); ≤ 512 Verbindungen; nach SIGTERM höchstens 2 s Geduld). Blockierende Arbeit wie bei Tauri nur auf `spawn_blocking` | hyper/tokio/tower stehen schon im Lockfile; `tiny_http` ist seit 2022 ohne Release | 016 E4 |
| A60 | **Transport**: `POST /api/<command>` mit den Namen und Argumenten der Tauri-Commands; Commands mit Ereignissen antworten als `text/event-stream` (`result` → `message`* → `end`; Ereignisse werden im Lauf-Thread serialisiert, Warteschlange ≤ 512, voller oder verschwundener Client wird losgelassen – der Lauf wartet nie; ≤ 32 Ströme). Ein Strom ohne `end` gilt im Frontend als verloren. Frontend: `core/backend/` wählt den Transport (`call`, `callStream`, `imageUrl`, Token `HOST`), `fetch` nur in `http.ts` | ein Build und eine Fassaden-Familie für beide Hüllen; kein WebSocket nötig | 016 E5, E6 |
| A61 | **Zugangsschutz des Servers** (`guard.rs`): Host-Header nur IP, `localhost`, Name ohne Punkt, private Endungen, `CC_ALLOWED_HOSTS` (sonst 403 mit Hinweis); `/api`, `/cover`, `/page`, `/download` nur same-origin (`Sec-Fetch-Site`, `Origin` = `Host`, Commands zusätzlich `X-CC-Request: 1` + JSON; `Sec-Fetch-Site` kommt nur über HTTPS/`localhost` – über einfaches HTTP schützt CORP die Bilder und Downloads, Review 016 #5); Passwort optional (`CC_PASSWORD`, HTTP Basic, Vergleich in konstanter Zeit, 1 s Pause nach falschem – **keine** Sperre, bremst Durchprobieren kaum); CSP wie im Desktop mit den Hashes der Inline-Skripte von `index.html` (Angular legt eines an – Tauri rechnet sie beim Build, der Server beim Start), `nosniff`, `frame-ancestors 'none'`, CORP `same-origin`; kein CORS, kein TLS (Reverse Proxy) | Heimnetz ohne TLS und meist ohne Login: DNS-Rebinding und fremde Seiten sind die realen Angriffe | 016 E10 |
| A62 | **Bibliothekswurzeln** (`Options.library_roots`, `CC_LIBRARY_ROOTS`): neue oder verschobene Kategorien, jeder Scan, der Thumbnail-Job und die Ordnerliste bleiben darunter – textlich (ganze Komponenten, kein `..`) und nach `canonicalize` (ein Link führt nicht hinaus); Fehler `outside_library`. Für **Dateien** hinter Links gilt dasselbe über `folders::LinkGuard` (Review 016 #1): der Scan listet einen Link auf eine Datei außerhalb nicht, `BookRegistry::path` gibt keinen Pfad heraus, der inzwischen hinausführt, Cover-Sidecars und der Thumbnail-Job fragen ihn ebenso. Ohne Wurzeln startet der Server nur an Loopback. Desktop: keine Wurzeln | über die Oberfläche wäre sonst jedes Archiv/PDF des Rechners lesbar | 016 E9 |
| A63 | **Ordnerliste statt Ordnerdialog** im Browser: `list_folders` (`folders.rs`, ≤ 2000 Ordner, versteckte aus, natürliche Reihenfolge), `FolderPicker` (APG-Listbox mit Tippen-zum-Springen) im Kategorien-Formular – kein zweiter Dialog | getippte Umlaute (NFC) treffen NFD-Ordner auf Linux nicht; Pfade bleiben opake Strings aus Rust | 016 E8 |
| A64 | **Mehrere Clients**: Leser-Grenze als Parameter (`ReaderService::with_sessions`, Server 8, Desktop 4), verdrängt wird das am längsten **ungenutzte** Buch; Tabs schließen ihre Bücher beim Verlassen (`pagehide`, `keepalive`). Jobs: `jobs::Broadcast` – mehrere Empfänger, später Empfänger bekommt den letzten Stand (`attach_job`); ein Empfänger, dessen Ereignisstrom weg ist (`Alive`), wird mit dem nächsten Ereignis oder Empfänger entlassen (Review 016 #2). Lesestand: eine Datei für alle. `GET /api/health` trägt eine Kennung je Prozessstart → Hinweis „Server neu gestartet“ | ein NAS hat mehrere Leser und Tabs, die neu geladen werden; ein offenes PDF hält seine Datei im Speicher | 016 E11 |
| A65 | **Im Browser anders** (`HOST = 'web'`): „Download“ (`GET /download/<cat>.<book>`, `attachment`, immer `application/octet-stream`) statt Standard-App/Dateimanager/Pfad kopieren; Vollbild über die Fullscreen-API (der Store folgt `fullscreenchange`); HTML-Menüleiste auf jedem OS, `F10` auch auf dem Mac (`keymap.web.json`); kein „Beenden“; Import liest die Datei im Browser (`import_legacy_text`) | ein Browser hat weder die Programme noch die Dialoge des Servers | 016 E7 |
| A66 | **Container**: Multi-Stage (Node 24 → Rust → `debian:trixie-slim`), `docker/entrypoint.sh` startet als root nur für `chown /config`, dann `setpriv` auf `PUID:PGID` (99:100) ohne neue Privilegien; `/config` (+ `cache/`), `/comics` (ro), Port 8080; `HEALTHCHECK` über `comic-commander-server --healthcheck`; `.gz` neben JS/CSS/HTML statt Kompression zur Laufzeit. Image `ghcr.io/krocon/comic-commander` (amd64 + arm64) erst, wenn ein Release **veröffentlicht** wird | Unraid-Konventionen (appdata, nobody:users, nichts in `docker.img`); glibc wie in der CI; kein curl im Image | 016 E12, E13 |
| A27 | Scan-Ereignisse mit Büchern in Teilen ≤ 2000 (`cached` + `cachedMore`, große `diff`, späte Öffner); Frontend zeigt Cache-Teile sofort (außer beim Neu-Scan derselben Kategorie), sammelt Diff-Teile bis `done` und sortiert einmal | 11 MB in einer Nachricht ~20 s im Debug-Build; erste Cover nach ~2 s | 004 |
| A67 | **Einstellungen** (009 E3): `settings.json` im App-Config-Ordner, `{version, settings}` mit nur den Abweichungen vom Default; **ein Schema für Rust und TS** (`settings-schema.json`: Typ, Grenzen, Default, `scope`; die Kopie in `src-tauri/src/` braucht der Docker-Build des Servers – Tests auf beiden Seiten halten sie gleich). `settings::sanitize` ist die Grenze: ungültig → verworfen + Warnung, unbekannte Schlüssel einer neueren Version bleiben (≤ 200, ≤ 4 KiB), kaputt → `.bad`, neuere Version → gelesen, nie geschrieben. `AppCore` hält den Stand und reicht ihn weiter (`apply_settings`): Cache-Grenzen als Atomics in `CoverCache`/`PageCache`, Sidecar-Schalter im `CoverService`, Threads beim Job-Start | eine Stelle für Defaults und Grenzen; eine ältere App überschreibt nichts, was sie nicht kennt |
| A68 | **Einstellungen je Gerät im Browser** (009 E5): `scope: "device"` (Sprache, Schema, Raster, Leser) liegt bei `HOST = 'web'` in `localStorage` (`cc.settings`), `scope: "app"` (Cache-Grenzen, Sidecars, Threads, Auto-Thumbnails) in der `settings.json` des Servers; `SettingsStore` teilt beim Laden und Schreiben, Rust kennt den Bereich nicht. Desktop: alles in `settings.json`. Ansichtszustand je Kategorie bleibt in `localStorage` (E10) | Tablet und PC am selben NAS behalten ihren Zoom; der Server speichert nichts, was nur ein Bildschirm betrifft |
| A69 | **i18n ohne Bibliothek** (009 E4, aus files-and-folders 015): Kataloge `*-texts.ts` (Englisch = Quelle) + `*-texts.de.ts`; `translatable(name, en, {de})` liefert einen Proxy, der bei jedem Zugriff das Sprach-Signal liest – Templates und `computed`s folgen ohne Neuladen. `core/i18n/format.ts` (`num`, `dateTime`, `bytes`) mit `Intl` in der Locale der Sprache. Aktionen: `ActionDef.label` ist ein Getter auf den Katalog `actions` – Menüleiste, natives Menü (`set_app_menu` wird neu gesendet) und Palette folgen. `catalogs.spec.ts`: jeder Schlüssel, gleiche Signatur, kein englischer Rest, jede Aktion, kein Text außerhalb der Kataloge | zwei Sprachen rechtfertigen keine Abhängigkeit; die Typen (`Translation<T>`) machen eine fehlende Übersetzung zum Compilerfehler |
| A70 | **Farbschemata** (009 E1/E2): `html[data-theme]` = `dark` (Default) · `light` · `system` · `paper` · `ink`; je Schema ein Token-Block in `styles.css`, kein Editor. `ThemeService` setzt das Attribut, merkt es in `localStorage` (`cc.theme`, von `main.ts` vor Angular angewendet – kein Aufblitzen) und stellt über `set_window_theme` die Titelleiste. `theme.spec.ts` liest `styles.css` und prüft Vollständigkeit und Kontraste (WCAG AA). `--ge-table-*` nur in `styles/ge-table-theme.css` | fünf feste Schemata statt 1 000 Zeilen Editor; die Prüfung fand zwei alte Schwächen (Fokusrahmen hell 2,6 : 1, Zähler dunkel 3,2 : 1) |
| A71 | **Sidecars schreiben nur auf Wunsch, nie vom Server** (009 E6): `covers.writeSidecars` (Default aus) + `Options.library_writes` (Desktop `true`, Server `false`); `sidecar::write_new` schreibt `Band.cbz{suffix}.jpg` (eigener Name je Buch – `Band.cbz` und `Band.pdf` teilen kein Cover) über eine temporäre Datei je Aufruf und einen Hardlink (ersetzt nie; ohne Hardlinks: prüfen, dann umbenennen), ein vorhandener Kandidat – auch ein hängender Link – lässt alles, wie es ist. Fehler (Freigabe nur lesbar) heißen nur: kein Sidecar | die einzige Stelle, an der die App in Comic-Ordner schreibt (legacy §10.2), eng und rückstandsfrei |
| A72 | **Cache leeren** (009 E8): `clear_cache(covers \| pages \| all)` als Command, nicht als Job; `CoverCache` und `PageCache` zählen, trimmen und leeren nur, was sie selbst angelegt haben (`<2 hex>/<16 hex>.jpg` bzw. Ordner `<16 hex>`), und nur wenn `covers`/`pages` echte Ordner sind (kein Link) – Seiten offener Bücher bleiben; während des Thumbnail-Jobs `job_running`. `cache_usage` misst beides für den Dialog | Sekunden statt Minuten – ein Job mit Fortschritt wäre Zeremonie; der Scan-Cache bleibt (er ist klein und spart den Neu-Scan) |
| A73 | **Duplikate in Stufen** (010 E5, 018: vierte Stufe s. A79): *identisch* (Größe → SHA-256 über Kopf/Ende, je 64 KiB; keine Datei wird dafür ganz gelesen – die Bytes vergleicht erst, wer eine Kopie wegnimmt, s. A75/A81. Eine beschädigte Kopie mit gleicher Größe, gleichem Anfang und Ende steht deshalb als identisch da und bleibt beim Aufräumen liegen; Hardlinks und Links aufs selbe Ziel sind **eine** Einheit, `sameAs`), *ähnlich* (Fingerabdruck = Seitenzahl ±1 + pHash der ersten vier Seiten, `phash::cluster` mit Zentrum und Radius – keine Ketten; Archive über `book::`, PDF über `pdf::`, einfarbige Titelseiten sind nicht vergleichbar), *Name* (Gleichheit eines normalisierten Schlüssels, Katalog `testdata/dup-name.cases.json` – keine Editierdistanz). Ein Buch steht in höchstens einer Gruppe; jedes Mitglied trägt, wie es zur Gruppe gehört. ComicInfo ist ein **Veto**: andere Serie/Nummer → nie ähnlich, nie namensgleich | formatübergreifend (CBR ↔ CBZ ↔ PDF) ohne falsche Treffer bei Bänden einer Serie; Zahlen bleiben im Schlüssel (`Band 1` ≠ `Band 2`) |
| A74 | **Fingerabdruck-Cache als Datei** (010 E3): bis 1.4.3 `<app cache>/duplicates.json`, **seit 020 in Teilen, s. A87** (Abschnitt je Kategorie; Schlüssel Pfad + Größe + mtime + ctime + Datei-Id; ≤ 128 MiB, kaputt → `.bad`; 018: auch die Hashes aller Seiten, gespeichert schon während des Laufs); Bücher, die nicht mehr im Scan stehen, fallen heraus. Der Cache entscheidet nie über das Löschen – der Löschjob rechnet frisch | der zweite Lauf über ein NAS öffnet kein Buch mehr; Pfade liegen mit dem Scan-Cache ohnehin dort |
| A75 | **Kopien entfernen nur als Job `dedupe`** – Papierkorb nur Desktop (010 E9, §8), Dubletten-Ordner s. A80: Auftrag = je Gruppe das behaltene Buch und die Kopien, alle **per Id** mit Größe und mtime wie gezeigt und der Beziehung zur behaltenen Datei. Je Kopie unmittelbar vor dem Papierkorb: Ids über `BookRegistry::path` (mit `LinkGuard`), behaltenes Buch unverändert (sonst ganze Gruppe übersprungen), Kopie unverändert und **nicht dieselbe Datei** (Gerät + Inode bzw. Volume + File-Index; unklar = ablehnen), Beziehung neu geprüft (`identical` → Bytevergleich, `similar` → beide Fingerabdrücke frisch + Veto, `name` → Schlüssel + Veto), danach beide noch einmal. Kein Fallback auf endgültiges Löschen (`trash_failed`), Bücher ohne mtime nie. Aus dem Review: Namen, die sich nur in einer Zahl unterscheiden, sind andere Bände (nie `similar`); `name` verlangt zwei lesbare Bücher mit Seitenzahl ±1; Pfade nur unter dem Ordner der Kategorie; die Schwelle ist höchstens die der letzten Suche; fehlt das behaltene Buch nach einem Papierkorb-Schritt, bricht der Job ab. Der Papierkorb ist eine übergebene Funktion (`dedupe::Trash`) – Tests brauchen keinen. Der Server bietet `start_dedupe` nicht an | das behaltene Exemplar wird nie angefasst; ein manipulierter Aufruf kann nur löschen, was die Prüfung als Kopie bestätigt |
| A76 | **Welches Exemplar bleibt, entscheidet das Frontend** (010 E1, `dup-rules.ts`, rein): Regeln in der Reihenfolge des Nutzers (ohne „Kopie“ im Namen, Format, Auflösung, Seiten, kürzerer Pfad …), die erste trennende entscheidet, nie die ganze Gruppe; ein Wert, der einem Exemplar fehlt, trennt nicht. Kopien, die nur den Namen teilen, sind ein **Vorschlag** und werden nie von selbst markiert. Stufen, Schwelle, Regeln und Format-Reihenfolge sind Einstellungen (`duplicates.*`). Ergebnis-Ansicht: Ebene über der Kategorie-Ansicht mit eigenen Tasten (APG-Listboxen), der Leser legt sich darüber, um ein Exemplar zu prüfen; nach dem Löschen verschwinden die Bücher sofort aus dem Raster, ein Neu-Scan bestätigt (E10) | Vorlieben („CBZ vor CBR“) gehören dem Nutzer; Rust prüft unabhängig davon jede Kopie |
| A77 | **„Öffnen mit“** (012 E1): `bundle.fileAssociations` für `.cbz/.cbr/.cb7/.cbt`; Pfade kommen als Argumente (Windows, Linux) oder `RunEvent::Opened` (macOS), die Hülle merkt sie sich (≤ 50), das Fenster holt sie mit `take_opened_books` als Bücher der Pseudo-Kategorie `app::OPENED_CATEGORY` (in der Registry gelistet, aber keine Kategorie: kein Scan, kein Cover, kein Job). Kein Single-Instance-Plugin (zweiter Aufruf = zweites Fenster) | auch hier nennt das Frontend nie einen Pfad; D-Bus als weitere Abhängigkeit nur für ein Fenster weniger lohnt nicht |
| A78 | **Als Standard-App für Comics festlegen** (`platform/default_app.rs`, nur Desktop): prüft und setzt die Standard-App für `.cbz/.cbr/.cb7/.cbt` (alle zusammen oder einzeln wählbar) aus den Einstellungen („Allgemein“) sowie über Datei → „Als Standard-App für Comics festlegen …“ und die Befehlspalette. macOS: `NSWorkspace` + `UTType` (`URLForApplicationToOpenContentType:` / `setDefaultApplicationAtURL:toOpenContentType:completionHandler:`, ab macOS 12; `src-tauri/Info.plist` ergänzt `UTImportedTypeDeclarations` für saubere UTIs auf Systemen ohne andere Comic-App; im losen Dev-Build `unavailable`); Windows: `AssocQueryStringW` + HKCU-Registrierung (`Software\Classes`, `Capabilities`, `RegisteredApplications`) + `SHChangeNotify` + Deep-Link `ms-settings:defaultapps?registeredAppUser=Comic%20Commander`, falls `UserChoice` geschützt ist; Linux: reines Rust über XDG `mimeapps.list` + `.desktop`-Suche (bei `$APPIMAGE` User-`.desktop`). Im Browser (`HOST = 'web'`) ausgeblendet | macOS-DMGs haben keinen Installer, Windows 10/11 schützt `UserChoice` gegen stille Änderungen, und Linux braucht kein externes `xdg-mime` |
| A79 | **Derselbe Band in einem anderen Scan** (018 A): Kandidaten billig (lockerer Namensschlüssel, ComicInfo, gleiche erste Seiten), nur die werden ganz gelesen (pHash je Seite, 120 s / 4 GiB / 2 000 Seiten je Buch, höchstens 32 Partner), dann Abgleich der Seitenfolgen (`duplicates::align`, Seite gleich bei ≤ 12 Bit). Derselbe Band: Deckung ≥ 0,80 in beide Richtungen; „enthalten“/„teilweise“ werden nur gezeigt und von keinem Aufräum-Weg angenommen. Kaputte Seiten zählen gegen ein Exemplar (`broken`); der Job behält nie ein Buch mit mehr kaputten Seiten. Fehler des Laufwerks sind keine kaputten Seiten und werden nicht gemerkt | gemessen trennt das sauber (gleich ≥ 0,94, verschieden ≤ 0,15); Schwarz-Weiß oder eine andere Sprache kann gleich aussehen, deshalb markiert die App solche Exemplare nur auf Wunsch (`duplicates.markScan`) |
| A80 | **Dubletten-Ordner** (018 C.2/C.3): derselbe Job und dieselben Prüfungen wie A75, nur der letzte Schritt ist ein Umbenennen **ohne Ersetzen** (`platform::rename_noreplace`) nach `<Ordner>/<relPath>` – nie kopieren, also nie über Laufwerksgrenzen (`other_drive`). Der Ordner muss leer oder durch die Merkdatei `.cc-duplicates` gekennzeichnet sein, darf keine Kategorie sein oder enthalten und kein Link sein; der Scan lässt jeden so gekennzeichneten Ordner aus. Vorschaubilder neben dem Buch gehen mit, wenn kein bleibendes Buch des Ordners dasselbe Bild nutzt (`duplicates::covers`). Der Server kann das nur mit `CC_DUPLICATES_MOVE_DIR` (verlangt `CC_PASSWORD`); ohne die Variable gibt es den Befehl nicht (404), ein Ziel in der Anfrage wird abgelehnt, und es gehen nur `identical` und `scan` | auf einem NAS gibt es keinen Papierkorb; verschieben lässt sich zurücknehmen, und der Server löscht weiterhin nie ein Buch |
| A81 | **Aufräum-Skript** (018 C.4, `duplicates::script`): POSIX-`sh`, jeder Name einfach quotiert, Namen mit Steuer- oder Bidi-Zeichen ausgelassen und gezählt; prüft je Schritt Größe, Inode und (bei gleichen Bytes) den Inhalt, vergleicht eine Kopie, deren Seiten die Suche nur an ihrem Zwilling gelesen hat, zuerst mit diesem (`RemoveCopy.twin`), und hält an, wenn das behaltene Buch fehlt; verschiebt nie auf ein anderes Laufwerk (`df -P`). Ablage auf dem Server nur mit `CC_PASSWORD` (`AppInfo.storesScripts`, sonst 404 und nur der Download), nur unter `<config>/exports/` mit einem Namen des Servers (50 Dateien, 256 MiB, voll → abgelehnt) | wer dem Container keine Schreibrechte gibt, räumt selbst auf; **die App führt nie ein Skript aus** |
| A82 | **Restzeit nur für die laufende Phase** (018 D, `duplicates::pace`): Tempo der letzten drei Minuten, Bücher aus dem Cache zählen null, nichts vor 10 s und 5 Büchern. Abgebrochen zeigt die Suche die Gruppen, die schon feststehen; wessen Seiten noch nicht verglichen sind, ist gekennzeichnet (`open`) und wird nie vorgemarkt | die Phasen sind verschieden schnell; lieber keine Angabe als eine geratene |
| A83 | **Wortfolge im Filter** `'…'`/`"…"` (auch typografisch, `+`/`-`): ganze Wörter direkt hintereinander im Pfad, Trennzeichen egal; Suche als `includes()` im `wordKey()` je Buch-Objekt, gebildet erst mit der ersten Folge | ein regulärer Ausdruck je Buch wäre langsamer; alte Filter bleiben gleich | 019 E1–E7 |
| A84 | **Ergebnis der letzten Duplikatsuche bleibt auf dem Server** (`AppCore::kept_duplicates`, nur im Speicher, nur die letzte Suche, mit Kategorie und Schwelle): Die Seite holt es über `kept_duplicates`, sobald ihre Bücherliste vollständig ist; eine beigetretene Suche nimmt ihr Ende ebenfalls von dort | Suchen dauern Stunden, der Browser ist dann zu; Gruppen ohne gelistete Bücher fielen sonst weg | 018 |
| A85 | **Fingerabdruck so tief wie nötig** (`duplicates::titles`): Titelseite aus Such-Cache, sonst Cover im App-Cache (± 2 Bit, Buch bleibt zu), sonst Buch; geöffnet wird, wer einen Partner haben kann, Seiten 2–4 nur bei passender Titelseite. ZIP-Listen nur aus dem zentralen Verzeichnis; beim Gruppieren Hashes vor Namen | fast jedes Buch hat eine eigene Titelseite; auf NAS und Festplatte kostet jedes Öffnen | 018 §6b |
| A86 | **Ganze Bücher in Graustufen vergleichen, gleiche Seitendaten nur einmal dekodieren** (`pages::Seen`, SHA-256 der Bytes); gelesen wird jede Seite – Prüfsummen aus dem Archiv-Verzeichnis beweisen nicht, dass die Seite heil ist, und das Skript des Servers verlässt sich auf die Suche | über 90 % der Zeit war Dekodieren | 018 §6c |
| A87 | **Duplikat-Cache in Teilen, die nie geändert werden** (`<app cache>/duplicates/<Kategorie>/00000001.json …`, `duplicates/cache/store.rs`): Zwischenspeichern hängt nur Neues an, am Ende wird verdichtet (erst neue Teile, dann die alten weg); ≤ 1 GiB für alle Kategorien, zuerst weichen lange unbenutzte Kategorien, dann einzelne Seitenfolgen; die Datei von 1.4.3 wird übernommen; `DupStats.cacheKept` sagt, was gespeichert ist | eine Datei ≤ 128 MiB verlor bei ~100 000 Büchern alle Seitenfolgen auf einmal und wurde alle 3 min ganz neu geschrieben | 020 |
| A88 | **Ordnung der Sammlung wird gelesen, nicht eingestellt** (`filing::layout`, rein): Zweige (oberste Ordner), je Zweig Form (`a/ab/Serie`, `a/Serie`, `Serie`, flach), Wörter, die nicht mitzählen, Schreibweise der Buchstabenordner, Jahresordner. Vorhandene Serienordner gehen immer vor; ohne jede Ordnung wird `a/ab/Serie` vorgeschlagen, `filing.layout` legt die Form neuer Ordner fest | die Sammlung sagt es selbst: in `_deu` passen alle 11 847 Serienordner zur gelernten Regel | 021 E3–E6 |
| A89 | **Einsortieren immer in zwei Schritten** (`jobs::filing`, eine Job-Art): der Plan ändert nichts und bleibt im Speicher des Servers (nur der letzte); der Client schickt Plan-Id, Buch-Ids und Zweige, **nie einen Pfad**. Vor jedem Schritt wird geprüft: Datei unverändert, Ziel frei, kein Link auf dem Weg, gleiches Laufwerk; dann Umbenennen ohne Ersetzen. Ein Fehler lässt das eine Buch liegen, der Rest geht weiter | der Server darf in der Sammlung schreiben – dann nur, was jemand gesehen und bestätigt hat | 021 E7 |
| A90 | **Die eine Stelle, an der der Server ein Buch löscht**: ein neues Exemplar im Import-Ordner. Bedingung schärfer als beim Verschieben: byte-gleich, oder das bleibende Buch hat **jede** Seite des neuen (`Alignment::first_lacks_nothing`) und keine kaputte. Die Kopie wird erst beiseite benannt (`<id>.cc-discard`), dann das bleibende Buch noch einmal angesehen, dann gelöscht. Ersetzte alte Bücher gehen in den Dubletten-Ordner, nie in den Müll | „verwerfen (löschen)“ steht so im Auftrag | 021 E9, E10, §6 |
| A91 | **Leere Ordner** (`filing::empty`): leer heißt nichts oder nur `.DS_Store`/`Thumbs.db`/`desktop.ini`; gelöscht wird mit `remove_dir` von unten nach oben, nie rekursiv. Nach jedem Umzug die leer gewordenen Ordner darüber, vorhandene nur auf Knopfdruck. Nie: Kategorie, Import- und Dubletten-Ordner, Ordner mit Merkdatei | ein Buch, das im letzten Augenblick dazukommt, lässt `remove_dir` scheitern statt zu verschwinden | 021 E12 |
| A92 | **Neu gruppieren verschiebt ganze Serienordner** (`layout::regroup` rein, `jobs::filing::regroup`): Plan alt → neu, der Client schickt nur Ids der Ordner; Buchstabenordner nach derselben gelernten Regel wie A88. Ein Ordner ist ein Buchstabenordner, wenn er so aussieht **und** seine Bücher nicht so heißen oder seine Unterordner zu ihm passen; alles Unklare (`_…`, Haufen, lose Bücher) bleibt und wird gezählt. Liegt am Ziel etwas, bleibt der Ordner – nie zusammenlegen, kopieren, löschen | ganze Ordner behalten Specials und Begleitdateien; 11 847 Umbenennungen statt 78 289 | 022 E1–E4 |
| A93 | **Rückgängig aus einem Protokoll, das vor jedem Schritt geschrieben wird** (`filing::journal`, `<config>/regroup/<Kategorie>.jsonl`, eine Zeile je Ordner): Abbruch und Absturz lassen sich zurücknehmen; ein abgebrochener Lauf mit derselben Form schreibt weiter, ein neuer ersetzt die Datei erst mit seinem ersten Schritt. Das Zurück läuft durch denselben Plan und dieselben Prüfungen | nur im Speicher wäre es nach einem Neustart des Containers weg | 022 E5 |
| A94 | **Was am Pfad hängt, geht beim Verschieben mit** (`app::regroup::Follow`): Lesestand und Cover je Ordner sofort, Scan-Liste (mit ComicInfo) und Fingerabdrücke gesammelt alle 60 s und am Ende, in jeder Kategorie, die dieselben Bücher zeigt. Ein laufender Scan wird vorher beendet | neu lesen hieße bei 107 000 Büchern auf dem NAS Tage | 022 E6 |
| A95 | **41 Sprachen, 39 davon auf Abruf** (`core/i18n/languages.ts`, `texts/<code>.ts`): Englisch (Quelle, Rückfall) und Deutsch stecken im Programm, jede andere Sprache ist eine Datei, die `setLanguage` erst lädt und dann zeigt; der letzte Wunsch gewinnt, ohne Datei bleibt die alte Sprache. `main.ts` nimmt die Sprache der letzten Sitzung (`cc.language`) vor dem ersten Bild. Mehrzahl über `forLanguage(code).pick` (`Intl.PluralRules`); Chromium kennt Zahlen und Datum von elf dieser Sprachen nicht → die eines Nachbarn, Datum in Ziffern (`NEIGHBOURS`). `catalogs.spec.ts` prüft jede Sprache: vollständig, Namen und Zahlen erhalten, alle Mehrzahlformen, richtige Schrift | ein Start lädt höchstens eine Sprache; die Typen machen eine Lücke zum Baufehler | 022 E7 |
| A96 | **Die Vorschau des Aufräum-Skripts fasst nur an, was sie zeigt** (`AppCore::dedupe_script`): Pfade aller Bücher einmal aus der Registry (`known`, ohne Zugriff), auf der Platte geprüft (`allows_many`: jedes Buch einmal, jeder Ordner einmal) werden nur die Gruppen der ersten Schritte – das ganze Skript prüft alle. Bilder nur, wo der Ordner sie nennt (`covers::Folder::images`). Was überholt ist, wird abgebrochen: `AbortSignal` bis `fetch()`, im Server hört der Thread auf, sobald hyper die Anfrage fallen lässt (`run_while_wanted`); der Dialog sagt, dass er arbeitet | mit 24 184 Exemplaren auf einem NAS stand der Dialog ohne Hinweis mit grauem Knopf da. Künstliche Sammlung (24 000 Exemplare, 20 000 Gruppen, M1 Max SSD): Vorschau 2,1 s → 0,11 s, sechs zugleich 5,9 s → 0,5 s, ganzes Skript 2,7 s → 1,6 s, Text Byte für Byte gleich; auf Unraid nicht gemessen | 018 C.4 |
| A97 | **Ein Serienschlüssel für Rust und TypeScript** (`filing::name::series_key` = `series-key.ts`, gemeinsamer Katalog `testdata/series-key.cases.json`): Umlaute als ae/oe/ue/ss, ohne Akzente, Satzzeichen, führende Nullen und Leerzeichen (außer zwischen zwei Ziffern und unter 5 Zeichen); `&` = `und` = `and`, aber ohne es ist es eine andere Serie (`King Kong`, `King und Kong`); `???` und `!!!` sind Wörter; `%e4` gilt als `ä`. `isNear` (ein Buchstabe, verlorener Umlaut, fehlendes `und`) schlägt nur vor. In der Serienansicht gewinnt der Ordnername, wenn der Name aus der Datei nur fast so heißt | „Betty & Dodge“ und „Betty und Dodge“ waren zwei Serien; was das Einsortieren zusammenlegt, muss auch das Raster als eine zeigen | 023 E1–E3, E7, E9 |
| A98 | **Ordner derselben Serie gehen Buch für Buch in einen davon** (`layout::merge` rein, `jobs::filing::loose`): je Bücherzweig; es bleibt der ohne Reste verlorener Zeichen, dann der mit mehr Wörtern, dann der vollste. Der Client nennt nur die Id des Ordners; ähnliche Namen sind Vorschläge ohne Häkchen, ebenso Namen, die sich nur durch ein Leerzeichen oder ein Bandwort am Ende (`Frostfeuer Band`) unterscheiden, wenn beide Ordner dieselben Nummern haben und kein Band in beiden denselben Titel trägt (`Miracleman`/`Miracle Man`; nicht bei `OnkelDagobert`: der Großbuchstabe im Wort zeigt das verlorene Leerzeichen). Als Nummer zählt die hinter dem Ordnernamen: `Die Abenteuer der 3A 06` ist Band 6, nicht 3. Der **eine** Name, der vom Client kommt, ist der einer Serie für Bücher ohne Seriennamen: Er geht durch `name::folder_name` und die gelernte Ordnung, ein vorhandener Ordner gewinnt | ein ganzer Ordner lässt sich nicht in einen vollen umbenennen; Buch für Buch gelten die Prüfungen aus 021 | 023 E6–E8 |
| A99 | **Nach dem Gruppieren gibt es keine leeren Ordner** (`loose` und `regroup`): Der Plan sucht sie mit `filing::empty` und nennt sie, der Lauf löscht zuerst sie. Auch Läufe mit Büchern stehen im Protokoll (`journal::Kind`), je Kategorie nur der letzte Lauf, gleich welcher Art. Was am Pfad hängt, folgt auch einzelnen Büchern; aus dem Protokoll fällt nach dem Zurück nur, was nachweislich nicht mehr am neuen Platz liegt, und nur, solange die Freigabe antwortet; beim Fingerabdruck zählt der Zustand direkt vor dem Umbenennen, weil sich `ctime` dabei ändert | so gewünscht; ohne den Vergleich davor würde ein inzwischen geändertes Buch seinen alten Abdruck behalten | 023 E10–E12 |

## DTO-Vertrag

| Rust | TypeScript | Hinweis |
|---|---|---|
| `model::BookFormat` (`lowercase`) | `BookFormat` in `scan.models.ts` | `'cbz' \| 'cbr' \| 'cb7' \| 'cbt' \| 'pdf'` |
| `model::BookEntry` | `BookEntry` | `path` opak, `relPath` nur Anzeige/Filter/Sortierung, `id` = `fnv64(path)` hex (003), `meta?` (011; Scan-Cache `VERSION = 3`) |
| `comic_info::{BookMeta, Manga}` | `BookMeta` in `scan.models.ts` | alle Felder optional, leere weggelassen; fehlt = noch nicht gelesen, `{}` = nichts gefunden; `manga` `no`/`yes`/`rtl` |
| `model::ScanStats` | `ScanStats` | |
| `scan_hub::ScanEvent` (`tag = "kind"`) | `ScanEvent` | `cached` (+`complete`), `cachedMore`, `started`, `batch`, `progress`, `diff`, `done`, `cancelled`, `failed`, nach `done` `metaProgress`/`meta` (`items: [{id, meta}]`)/`metaDone` (011); Bücher je Ereignis ≤ `MESSAGE_BOOKS` (2000) |
| `categories::{Category, ThumbsDim, CategoriesConfig, CategoriesLoaded}` | `categories.models.ts` | Feldnamen wie die alte `config.json` |
| `legacy_import::{LegacyImport, ImportNote}` | `categories.models.ts` | `ImportNote.index = null` = Kategorie ausgelassen |
| `config_file::ConfigWarning` | `ConfigWarning` | `broken` / `unreadable` |
| `model::AppInfo` | `AppInfo` in `about.models.ts` | |
| `reader::model::{OpenedBook, PageInfo, PageDims, ReaderEvent}` | `core/reader/reader.models.ts` | `ReaderEvent` `tag = "kind"`: `dims`, `done`, `failed` |
| `reading_state::ReadingPosition` | `ReadingPosition` | `{ page, pages, updatedMs, rotation }` (014: 0/90/180/270, alte Dateien → 0); `OpenedBook.rotation` ebenso |
| `app_menu::{MenuSpec, TopMenu, MenuItemSpec}` (`tag = "kind"`) | `MenuSpec` in `core/menu/menu-api.ts` | Eintrag `action` (`id`, `label`, `accelerator?`, `enabled`, `checked?`), `separator`, `submenu` |
| `keymap_file::KeymapOverrides` | `KeymapOverrides` in `core/menu/menu-api.ts` | `{ bindings: Record<actionId, chord[]>, warning }` |
| `jobs::thumbs::{JobEvent, ThumbsProgress, ThumbError, ReadyBook}` | `core/jobs/jobs.models.ts` | `JobEvent` `tag = "kind"`: `counting`, `progress`, `done` (`cancelled`, `errorList` ≤ 1 000), `failed` |
| `folders::{FolderListing, FolderEntry}` | `categories.models.ts` | Ordnerliste des Servers (016): `path` opak, `''` = Liste der Wurzeln; `parent: null` = oben |
| `server::api::health` | `ServerHealth` in `core/backend/http.ts` | `{ status, version, instance }` – nur Server |
| `duplicates::model::{DupOptions, DupGroup, DupMember, DupStats, DupEvent}`, `jobs::dedupe::{DedupeGroup, Shown, RemoveCopy, DedupeEvent, Skipped}` | `core/duplicates/duplicates.models.ts` | 010: `DupEvent`/`DedupeEvent` `tag = "kind"` (`progress`, `done`, `failed`); Mitglieder nur mit `bookId` – Größe, Datum, Pfad kommen aus dem `BookEntry`; `relationBetween()` auf beiden Seiten gleich |
| `jobs::filing::{Plan, PlanBranch, PlanItem, PlanTarget, PlanPartner, FilingEvent, FileBook, Decision, Copy, Discard, Source, Step}`, `filing::layout::Shape` | `core/filing/filing.models.ts` | 021, 022 (`Plan.regroup`: `RegroupPlan`, `RegroupArea`, `RegroupFolder`, `LastRun`), 023 (`Plan.merges`: `PlanMerge`, `Plan.last`: `LastBooks`, `Plan.undo`, `Orders.series`: `SeriesOrder`): `FilingEvent` `tag = "kind"` (`progress`, `planned`, `done`, `failed`); `PlanTarget.folder` und `relPath` sind nur Anzeige |
| `model::OpenedBooks` | `OpenedBooks` in `core/books/books-api.ts` | 012 E1: `{ categoryId, books }` – Bücher vom System |
| `settings::{LoadedSettings, SettingsWarning, ImportReport}`, `model::CacheUsage`, `platform::default_app::{DefaultAppStatus, FormatDefaultStatus, SetDefaultAppResult}` | `core/settings/settings.models.ts` | 009: `settings` = nur Abweichungen vom Default; `SettingsWarning.file` ist ein Dateiname, nie ein Pfad; Schema `settings-schema.json` auf beiden Seiten; Standard-App-Status je Format (`cbz`/`cbr`/`cb7`/`cbt`, nur Desktop) |
| `FsError { code, message, path }` | `FsError` in `fs-error.ts` | Codes `snake_case` (016: `outside_library`, 009: `invalid_settings`); UI-Text nur aus `describeFsError()` (Katalog `fs-error-texts.ts`, en/de); `fs-error.spec.ts` vergleicht die Codes mit `error.rs` |

Die Listen `SUPPORTED_EXTENSIONS`, `DEFAULT_EXTENSIONS`, `ICONS` stehen in `categories.rs` und `category-form.ts`;
`category-form.spec.ts` vergleicht sie mit der Rust-Quelle.

## Commands

| Command | Parameter | Rückgabe | Fehler |
|---|---|---|---|
| `get_app_info` | – | `AppInfo` | – |
| `default_comics_dir` | – | `string \| null` (`~/Comics`, nur wenn vorhanden) | – |
| `load_categories` | – | `CategoriesLoaded` | – (Probleme als `warning`) |
| `save_categories` | `config` | `CategoriesConfig` (bereinigt, Ids/Titel vergeben) | `invalid_categories`, `io` |
| `pick_folder` | `start?` | `string \| null` | `invalid_path`, `not_found` |
| `import_legacy_config` | – | `LegacyImport \| null` | `invalid_legacy_config`, `io` |
| `open_category` | `id`, `onEvent: Channel<ScanEvent>` | `void` (alles weitere als Ereignis) | `unknown_category` |
| `cancel_scan` | `id` | `void` | – |
| `open_book_external` | `categoryId`, `bookId` | `void` | `unknown_book`, `not_found`, `io` |
| `reveal_book` | `categoryId`, `bookId` | `void` | `unknown_book`, `not_found`, `program_not_found`, `io` |
| `open_book` | `categoryId`, `bookId`, `onEvent: Channel<ReaderEvent>` | `OpenedBook` (PDF: Seiten „Seite N“ mit Größen, sofort `done`) | `unknown_book`, `not_found`, `archive_*` (PDF kaputt/verschlüsselt), `no_image`, `timeout` |
| `close_book` | `token` | `void` | – |
| `save_reading_position` | `categoryId`, `bookId`, `page`, `pages`, `rotation` (014, fehlend = 0) | `void` | `unknown_book`, `io` |
| `load_reading_state` | – | `Record<bookId, ReadingPosition>` | – |
| `toggle_fullscreen` | (Fenster) | `boolean` | `io` |
| `start_generate_thumbs` | `categoryIds` (leer = alle), `onEvent: Channel<JobEvent>` | `string` (Job-Id) | `job_running`, `unknown_category` |
| `pause_job` | `jobId`, `paused` | `void` | – |
| `cancel_job` | `jobId` | `void` | – |
| `set_app_menu` | `spec: MenuSpec` | `void` (nur macOS wirksam) | `invalid_menu` |
| `load_keymap_overrides` | – | `KeymapOverrides` | – (Probleme als `warning`) |
| `quit_app` | – | `void` | – |
| `load_settings` | – | `LoadedSettings` (009) | – (Probleme als `warnings`) |
| `save_settings` | `settings` (Abweichungen vom Default) | `SettingsWarning[]` – was Rust verworfen hat | `io`, `permission_denied` |
| `export_settings` | – (Speichern-Dialog, nur Desktop) | Dateiname \| `null` | `io`, `permission_denied` |
| `import_settings` | – (Datei-Dialog, nur Desktop) | `ImportReport \| null` | `invalid_settings`, `io` |
| `cache_usage` | – | `CacheUsage` | – |
| `clear_cache` | `what`: `covers` \| `pages` \| `all` | `CacheUsage` (was übrig ist) | `job_running`, `invalid_path` |
| `set_window_theme` | `theme`: `light` \| `dark` \| sonst System (nur Desktop) | `void` | `io` |
| `get_default_app_status` | – (nur Desktop) | `DefaultAppStatus` (`mode`, Status je Format `.cbz/.cbr/.cb7/.cbt`) | – |
| `set_default_app` | `extensions: string[]` (nur Desktop) | `SetDefaultAppResult` (`status`, `outcome`, `failed`) | `unsupported_format`, `permission_denied`, `invalid_path`, `not_found`, `no_home_directory`, `io` |
| `start_find_duplicates` | `categoryId`, `options: DupOptions`, `bookIds?` (nur diese Bücher, 018), `onEvent: Channel<DupEvent>` | `string` (Job-Id `duplicates-N`) | `job_running`, `unknown_category`, `outside_library` |
| `start_dedupe` | `categoryId`, `groups: DedupeGroup[]`, `threshold`, `onEvent: Channel<DedupeEvent>` (**nur Desktop**) | `string` (Job-Id `dedupe-N`) | `job_running`, `unknown_category`, `outside_library`, `duplicate_changed` (Auftrag unsinnig: nichts zu löschen, eine Id doppelt) |
| `start_move_duplicates` | wie `start_dedupe`; das Ziel steht nur in der Einstellung `duplicates.moveDir` (Desktop) bzw. in `CC_DUPLICATES_MOVE_DIR` (**Server nur mit dieser Variable**) | `string` (Job-Id `dedupe-N`) | wie `start_dedupe`, `invalid_move_dir` |
| `dedupe_script` | `categoryId`, `groups`, `options: { action, target, replace? }`, `preview` | `Script` (`preview`: nur die ersten Schritte) | `invalid_export`, `export_too_large`, `unknown_book`, `duplicate_changed` |
| `save_dedupe_script` | `categoryId`, `groups`, `options` (**nur Desktop**, Speichern-Dialog) | `string \| null` (Dateiname) | wie `dedupe_script` |
| `store_dedupe_script` | `categoryId`, `groups`, `options` (**nur Server mit `CC_PASSWORD`**, sonst 404) | `string` (Pfad unter `exports/`) | wie `dedupe_script`, `exports_full` |
| `start_filing_plan` | `categoryId`, `source: imports \| loose \| empty \| regroup`, `layout?: Shape`, für `regroup` (022) dazu `area?` (Id eines obersten Ordners), für `regroup` und `loose` (023) `undo?: boolean`, `onEvent: Channel<FilingEvent>` (**nur Server mit `CC_IMPORT_DIR`**, sonst 404) | `string` (Job-Id `filing-N`); letztes Ereignis `planned` | `job_running`, `unknown_category`, `outside_library`, `invalid_import_dir` |
| `kept_filing_plan` | `categoryId` (wie oben) | `Plan \| null` – der letzte Plan, solange er noch gilt | – |
| `start_filing` | `planId`, `file: [{ bookId, branch }]`, `groups: [{ keep, remove: [{ bookId, relation }] }]`, `discard: delete \| move`, `folders?: string[]` (Ids, `regroup`: Serienordner, `loose`: `merges`), `series?: [{ name, books: [{ bookId, branch }] }]` (nur `loose`, 023), `onEvent` (wie oben) | `string` (Job-Id `filing-N`); letztes Ereignis `done` | `plan_expired`, `job_running`, `invalid_import_dir`, `invalid_move_dir`; je Buch in `done.skipped`: `already_exists`, `duplicate_changed`, `other_drive`, `old_set_aside`, `moved_partly` … (bei `regroup` je Ordner, bei `merges` je Ordner und Grund einmal) |
| `take_opened_books` | – (nur Desktop) | `OpenedBooks` – was das System seit dem letzten Aufruf übergeben hat | – |

**Ereignis `menu-action`** (`{ id }`, 008): Klick im nativen Menü → `MenuApi.onAction` (einzige Stelle mit `listen`)
→ `ActionService.run(id)`.

**URI-Schema `cccover`** (kein Command, A17): `convertFileSrc('<cat>.<book>.<dim>', 'cccover')` + `?v=<mtime>` →
`cccover://localhost/…` (macOS/Linux) bzw. `http://cccover.localhost/…` (Windows). Antwort `image/jpeg`/`image/png`
oder Status nach A22.

**URI-Schema `ccpage`** (005, A29): `convertFileSrc('<token>.<seite>.<breite>', 'ccpage')` → Bild oder 404 (Token/Seite
unbekannt), 415 (kein Bild), 422, 503. CSP: `img-src 'self' data: cccover: http://cccover.localhost ccpage:
http://ccpage.localhost`.

## HTTP (Server, 016)

Der Server bietet die Commands der Tabelle oben unter `POST /api/<command>` an (Argumente als JSON-Objekt, Header
`Content-Type: application/json` und `X-CC-Request: 1`) – außer denen, die ein Fenster oder einen Desktop brauchen:
`pick_folder`, `import_legacy_config`, `open_book_external`, `reveal_book`, `toggle_fullscreen`, `set_app_menu`,
`quit_app`. `default_comics_dir` liefert dort die erste vorhandene Bibliothekswurzel. Nur über HTTP (die Tauri-App
bekommt sie nicht – keine neue Fläche in der WebView):

| Command | Parameter | Rückgabe | Fehler |
|---|---|---|---|
| `list_folders` | `path: string \| null` (`null` = Start) | `FolderListing` | `outside_library`, `invalid_path`, `not_found`, `not_a_directory`, `permission_denied` |
| `import_legacy_text` | `text` (≤ 1 MiB), `name?` (nur Anzeige) | `LegacyImport` | `invalid_legacy_config` |
| `attach_job` | `kind: 'thumbs'` + Ereignisstrom | `string \| null` (Job-Id; `null` = läuft nichts) | – |
| `kept_duplicates` (nur Server) | `categoryId` | `KeptSearch { categoryId, threshold, result } \| null` | – |

| Weg | Antwort |
|---|---|
| `POST /api/<command>` | `200` + JSON; Fehler: Status + `FsError` (404 `unknown_*`/`not_found`, 400 `invalid_*`/`not_a_directory`/`outside_library`, 403 `permission_denied`, 409 `job_running`, 422 Archiv/Bild, 503 `busy`, 504 `timeout`, sonst 500); unbekannter Command 404, unpassende Argumente 400 |
| … `open_category`, `open_book`, `start_generate_thumbs`, `attach_job` | `text/event-stream`: `event: result` (Rückgabewert), `event: message` je Ereignis, `: ping` alle 15 s, `event: end` |
| `GET /cover/<cat>.<book>.<dim>?v=<mtime>` | wie `cccover` (A17, A22); `private, immutable` |
| `GET /page/<token>.<seite>.<breite>` | wie `ccpage` (A29) |
| `GET /download/<cat>.<book>` | das Buch als Anhang (RFC 6266/5987), ≤ 16 gleichzeitig |
| `GET /api/health` | `{ status, version, instance }`, ohne Passwort |
| `GET /…` | das Frontend aus `CC_WEB_DIR`: `index.html` `no-cache`, Dateien mit Hash `immutable`, `.gz` für Browser mit gzip |

## Messungen

**Threads im Stapellauf (1.6.0, 28.12.2026)** – Apple M1 Max (10 Kerne, 64 GB, lokale SSD), Release-Build, je Zahl ein
eigener Prozess, Median aus drei Runden: 34 echte Bücher (14 CBZ, 20 CBR, 1,1 GB, Dateien im Datei-Cache des Systems),
je zwei Cover (200×300, 800×1200), leerer Cover-Cache. Befehl: `CC_MEASURE_BOOKS=<Ordner> CC_MEASURE_THREADS=<n>
/usr/bin/time -l <Testbinary> measure_threads --ignored --nocapture`.

| Threads (Einstellung) | Cover je Sekunde | Spitzenspeicher des Prozesses | vorher (ZIP ganz gelesen) |
|---|---|---|---|
| 1 | 18 | 163 MB | 12 |
| 2 | 35 | 280 MB | 21 |
| 4 | 65 | 360 MB | 28 |
| 8 | 117 | 420 MB | 19 |
| 16 | 135 | 590 MB | 19 |

Die letzte Spalte zeigt einen Fehler, den erst diese Messung fand: `zip` 9 sucht in der Voreinstellung das Verzeichnis
**durch die ganze Datei** – jedes CBZ wurde für ein Cover vollständig gelesen, auch über das Netz. Seither wird zuerst an
der im Dateiende genannten Stelle gelesen (`zip_book::parse`), gesucht nur noch, wenn dort nichts ist. Die Automatik (0,
höchstens 4) blieb unverändert; sie anzuheben ist Marcs Entscheidung. Nicht gemessen: NAS und einzelne Festplatte.

**Neu gruppieren (Design 022, 28.12.2026)** – Apple M1 Max, lokale SSD, Release-Build des Servers, `_deu` aus
`files.json` mit leeren Dateien nachgebaut (78 197 Bücher, 11 843 Serienordner):

| Schritt | Zeit |
|---|---|
| Plan `a/ab/Serie` → `a/Serie` | 1,5 s |
| 3 232 Ordner verschoben, dann abgebrochen | 1,5 s |
| nachsehen, die übrigen 8 588 verschoben | 1,5 s + 3,4 s |
| Rückgängig: Plan + 11 820 Ordner | 1,2 s + 3,2 s |

Danach lag jede Datei wieder an ihrem Platz. Auf dem Mac blieben 23 Ordner liegen, auf dem NAS wären es drei
(`d/do/do`, `h/ho/ho`, `m/mw/mw`): Ihr neuer Name ist der eines Buchstabenordners, und macOS unterscheidet Groß- und
Kleinschreibung nicht. Ein Ordner auf zwei Platten (mergerfs im Container): hin und zurück vollständig, wenn das
Dateisystem den neuen Platz auf jeder Platte anlegt (`category.create=mfs`); mit der pfadtreuen Voreinstellung bleibt beim
Zurück ein Teil liegen und wird als `moved_partly` gemeldet. Echtes shfs und NAS: nicht gemessen.

**Gleiche Serien zusammenlegen (Design 023, 31.12.2026)** – Apple M1 Max, lokale SSD, Release-Build des Servers, die
Ordnerstruktur von `_deu` mit winzigen Dateien nachgebaut (54 825 Bücher, 162 485 Dateien, 14 716 Ordner):

| Schritt | Ergebnis | Zeit |
|---|---|---|
| Plan | 2 764 lose Bücher mit Platz, 243 Ordner derselben Serie (1 275 Bücher), 63 Vorschläge, 597 Bücher ohne Serie, 4 709 leere Ordner; 2,0 MB JSON | 2,5 s |
| Ausführen | 4 039 Bücher verschoben, 7 591 Ordner gelöscht, nichts übersprungen; 7 326 Ordner übrig | 4,7 s |
| noch einmal nachsehen | nichts mehr zu tun | 1,9 s |
| Rückgängig: Plan + Lauf | alle 162 485 Dateien an ihrem alten Platz | 0,7 s + 12 s |
| danach neu gruppieren `a/ab/Serie` → `a/Serie` und zurück | 6 930 Ordner, alle Dateien wieder an ihrem Platz | 3,0 s + 1,9 s |

Serienansicht im Browser (Node, 54 863 Namen): 325 ms statt 202 ms für alle Bücher; Serien mit nur einem Buch 5 193 statt
5 800. Echtes NAS und shfs: nicht gemessen.

**Scan (Design 002, 22.10.2026)** – Container (2 Kerne, ext4), Release-Build,
`cargo test --release --lib -- --ignored --nocapture measure`: 50 000 leere `.cbr` in 2 500 Ordnern.

| Schritt | Zeit | Größe |
|---|---|---|
| Erstscan inkl. Sortieren + Cache schreiben | 0,52 s | Cache-Datei 11,5 MB |
| Cache lesen + prüfen | 30 ms | |
| Ereignis `cached` serialisieren | 25 ms | 11,5 MB JSON über den Channel |

JSON reicht (Schwelle 300 ms aus E5). Marcs Sammlung „Comics“ (584 Bücher, Spiegel aus leeren Dateien mit
denselben Namen): Erstscan und Anzeige < 1 s im Debug-Build. Netzlaufwerke: noch nicht gemessen (Mac).

**Cover (Design 003, 22.10.2026)** – Container, Release-Build, `CC_REAL_BOOKS=<dir> cargo test --release --lib --
--ignored --nocapture real_books`, drei echte Bücher aus Marcs Sammlung (nur im Scratch-Ordner):

| Buch | erstes Cover 200×300 | aus dem Cache | 800×1200 (`_xl`) |
|---|---|---|---|
| RAR4 (Goofy Magazin, 18 MB) | 38 ms | 0,05 ms | 113 ms |
| ZIP als CBR | 84 ms | 0,05 ms | 140 ms |
| RAR5 | 77 ms | 0,05 ms | 165 ms |

Cover 200×300 ≈ 10–25 KB, `_xl` ≈ 200–300 KB (mehr als die geschätzten 120 KB; 2 GiB reichen trotzdem für > 7 000
`_xl`-Cover). Im Debug-Build dauert ein RAR-Cover 1–3 s – im Fenster zuerst das Format-Kürzel, dann das Cover.

**Cover-Grid (Design 004, 22.10.2026)** – Container, Xvfb, 50 000 leere `.cbz` in 2 500 Ordnern:

| Schritt | Debug-Build | Release-Build |
|---|---|---|
| Neustart mit Cache: erste 2 000 Bücher sichtbar | ~2 s | 2,3 s (Fenster nach 1,7 s) |
| alle 50 000 Bücher (25 Teile) | ~21 s | 2,6 s |
| Hintergrund-Scan fertig | ~22 s | 2,9 s |

**Regal (Design 015, 24.10.2026)** – Container, Xvfb (Software-Rendering), Debug-Build, 50 000 leere `.cbz` in 2 500
Ordnern, 1024 × 768: 30 × Bild-ab inkl. `xdotool` **1,8 s im Regal** gegen 1,06 s im Raster; schnelles Mausrad
(10 Schritte auf einmal) ohne leere Bilder, die Bücher stehen nach ≤ 2 Bildern auf ihren Böden. Mehr DOM je Buch
(Falz, Schatten, Etikett) kostet; auf dem Mac (GPU) nachmessen.

Filter über 50 000 Bücher (Vitest, `filter-logic.perf.spec.ts`) deutlich < 50 ms (Wortfolge über 80 000: ~23 ms, beim
ersten Mal ~63 ms, Design 019); 30 × Bild-ab in 1,3 s inkl.
`xdotool` (Debug); `Ctrl+End` sofort. Im Debug-Build ist der IPC-Transport der Engpass (~0,5 MB/s; Rust 0,7 s,
Frontend 40–60 ms je Ereignis). Auf dem Mac nachmessen.

**Thumbnails im Stapel (Design 007, 23.10.2026)** – Container (2 Kerne → 1 Job-Thread), **Debug-Build**, 1 001 Bücher
(1200 × 1800 JPEG), 2 Größen: ~1 680 fehlende Cover, ≈ 7/s, Restzeit-Schätzung nach wenigen Sekunden stabil
(~4 min); Grid scrollt und Leser blättert während des Laufs flüssig; Abbruch → nur ganze `.jpg`, neuer Lauf setzt
fort. Release und Marcs NAS auf dem Mac messen.

**PDF (Design 006, 23.10.2026)** – Container, Release-Probe mit `hayro` 0.8, Seite auf 1600 px Breite:

| PDF | öffnen | Seite 1 |
|---|---|---|
| Scan, 40 Seiten 1988 × 3056 JPEG (10 MB) | 5 ms | 72 ms gerendert, ~0 ms über den Schnellweg |
| Vektor (Text, Formen, Bild), A4 | 0,1 ms | 26 ms |
| gemischte Seitengrößen | 0,8 ms | 12 ms |

Marcs „Make“-Hefte (Zeitschriften-PDFs) auf dem Mac abnehmen.

**Leser (Design 005, 23.10.2026)** – Container (2 Kerne), Release-Build, `cargo test --release --lib -- --ignored
--nocapture measure_reader`, 200 Seiten 1600 × 2400 (Zeiten ab `open`):

| Buch | öffnen | erste Seite | Seite 100 | skaliert auf 1024 | Hintergrund-Durchlauf |
|---|---|---|---|---|---|
| CBZ (42 MiB) | 43 ms | 82 ms | 40 ms | 186 ms | 0,3 s (Maße) |
| CBT (212 MiB) | 1 ms | 2 ms | 1 ms | 148 ms | 0,15 s |
| CBR, RAR4 gespeichert (211 MiB) | 2 ms | 5 ms | 2 ms | 147 ms | – |
| CB7 solide (LZMA2) | 1 ms | 10 ms | 454 ms (wartet aufs Entpacken) | 161 ms | 0,9 s (entpackt) |

Akzeptanz „erste Seite < 500 ms“ erfüllt. Im Debug-Build dauert das Skalieren großer Seiten (6000 × 9000) mehrere
Sekunden – nur Release messen. Echte CBR (RAR5, solide, komprimiert) aus Marcs Sammlung: auf dem Mac nachmessen.

**Server und Image (Design 016, 07.12.2026)** – Mac (Apple Silicon), Docker Desktop, Image für arm64: 157 MB
entpackt (Basis `debian:trixie-slim`), davon Server-Binary 9,3 MB (gestrippt), Frontend 1,7 MB (JS 853 KB,
gzip 244 KB); der Server hängt nur an `libc`, `libm`, `libgcc_s`, `libstdc++`. Start bis „healthy“ 2,2 s,
`docker stop` 0,1 s. `docker/smoke-test.sh` (Start als root mit PUID/PGID, Scan, Cover, Seite, Download,
Zugangsschutz, Neustart, Passwort): 11 Schritte in etwa 3 s. Auf Marcs Unraid 7.3.1 (Image 1.1.0,
23.12.2026): Erstscan über `/mnt/user` (FUSE) 48 Bücher in etwa 0,1 s, 24 fehlende Cover in etwa 1,1 s, „healthy“ nach
höchstens 13 s; eine große Sammlung ist noch nicht gemessen (`docs/unraid.md`).

## Abhängigkeiten

Neue npm-Pakete oder Crates nur mit Begründung in dieser Tabelle (CLAUDE.md §4).

| Paket | Seite | Wofür | Seit |
|---|---|---|---|
| `tauri`, `tauri-build`, `@tauri-apps/api`, `@tauri-apps/cli` | beide | Desktop-Gerüst | 001 |
| `serde` (Features `derive`, `rc`), `serde_json` | Rust | DTOs, Konfig, Cache; `rc` (021): der Plan steht als `Arc<Plan>` im Ereignis und im Speicher, ohne Kopie | 001, 021 |
| `tempfile` (dev) | Rust | Tests mit echtem Dateisystem | 001 |
| `tauri-plugin-dialog` 2 (nur Rust-API, **keine** Capability) | Rust | nativer Ordner-/Dateidialog (A11) | 002 |
| `@angular/*` 22, `rxjs`, `tslib` | Frontend | UI | 001 |
| `@guiexpert/table` 1.1.102, `@guiexpert/angular-table` 22.1.102 | Frontend | Cover-Grid (ab 004; schon gepinnt) | 001 |
| Font Awesome 4.5.0 (Assets `src/assets/font-awesome-4.5.0/`, CSS MIT, Font SIL OFL 1.1) | Frontend | Icons (A15) | 002 |
| `zip` 9 (`deflate-flate2`) | Rust | CBZ und ZIP-als-CBR lesen | 003 |
| `tar` 0.4 | Rust | CBT lesen | 003 |
| `unrar-ng-sys` =0.7.7 (vendierte UnRAR-Quellen, C++, unRAR-Lizenz → `docs/licenses.md` in 012) | Rust | CBR (RAR4/RAR5), einziges FFI | 003 |
| `sevenz-rust2` 0.24 (`bzip2`, `ppmd`), `lzma-rust2` 0.23, `crc32fast` | Rust | CB7, fail-closed Header-Prüfung aus fnf | 003 |
| `image` 0.25 (`jpeg png gif webp bmp`) | Rust | dekodieren mit Limits, verkleinern, JPEG | 003 |
| `zune-jpeg`, `zune-core` 0.5 (MIT/Apache-2.0/Zlib) | Rust | JPEG nur in Graustufen dekodieren (`image` bietet das nicht); beide schon über `image` im Lockfile | 018 §6c |
| `hayro` 0.8 (+ `hayro-interpret`, `hayro-syntax`, `vello_cpu`, eingebettete Standard-Fonts aus PDFium/Foxit, BSD) – Lizenzen in 012 nach `docs/licenses.md` | Rust | PDF: Seiten zählen, Größen, Schnellweg, rendern | 006 |
| `flate2` 1 (schon über `zip` im Baum) | Rust | PDF-Streams vorab begrenzt entpacken (Bomben, Review 006 #1) | 006 |
| `quick-xml` 0.42 (`default-features = false`, über `plist` schon im Baum) | Rust | `ComicInfo.xml` lesen (A47) | 011 |
| `open` 5 (wie fnf) | Rust | Buch mit der Standard-App öffnen (`that_detached`, ohne Shell) | 004 |
| `vitest`, `jsdom`, `eslint`, `angular-eslint`, `typescript-eslint`, `prettier` | dev | Tests, Lint, Format | 001 |
| `axum` 0.8 (`http1`, `json`, `tokio`; ohne Default-Features), `tokio` 1 (direkt) | Server | HTTP-Routen, Extraktoren, SSE; Laufzeit (A59) | 016 |
| `hyper` 1 (`http1`, `server`), `hyper-util` (`tokio`), `tower` 0.5 (`util`) | Server | eigene Annahmeschleife mit Timer und Verbindungsgrenze; Router als Dienst je Verbindung, in Tests ohne Socket (`oneshot`) | 016 |
| `futures-core`, `tokio-util` (`io`) | Server | Ereignisstrom und Download sind ein `Stream` | 016 |
| `base64` 0.22, `percent-encoding` 2, `sha2` 0.10 | Server | `Authorization: Basic`, Dateiname in `Content-Disposition`, CSP-Hash des Inline-Skripts (wie `tauri-codegen`) – alle schon im Lockfile der Desktop-App | 016 |
| `http-body-util`, `zip`, `image` (dev, Server) | Server | Antworten lesen, Testbücher schreiben | 016 |
| `sha2` 0.10 | Rust (Kern) | Stufe 1 der Duplikatsuche: SHA-256 über Größe, Kopf und Ende; war über die Server-Crate schon im Lockfile | 010 |
| `unicode-normalization` 0.1 | Rust (Kern) | NFC für den Namensschlüssel und das ComicInfo-Veto (Dateinamen kommen in NFC und NFD vor); reine Tabellen, zieht nur `tinyvec` | 010 E6 |
| `libc` 0.2 (nur Unix) | Rust (Kern) | Umbenennen ohne Ersetzen in einem Schritt (`renameat2` mit `RENAME_NOREPLACE` unter Linux, `renamex_np` mit `RENAME_EXCL` auf macOS) – `std::fs::rename` überschreibt; war über `std`-nahe Crates schon im Lockfile | 018 C.2 |
| `trash` 5.4 (`default-features = false`, `coinit_apartmentthreaded`, `freedesktop`; optional, nur Feature `desktop`) | Rust (Desktop) | Papierkorb je OS – die einzige Art zu löschen; ohne `jiff` wie in files-and-folders; der Server bindet die Crate nicht ein | 010 E9 |
| `windows-sys` 0.61 (nur Windows: `Win32_Foundation`, `Win32_Security`, `Win32_Storage_FileSystem`, `Win32_System_Registry`, `Win32_UI_Shell`) | Rust (Kern / Desktop) | Volume-Seriennummer + File-Index für „dieselbe Datei“, `GetDriveTypeW` (Papierkorb nur auf festen Laufwerken), `AssocQueryStringW` + HKCU-Registrierung für Standard-App (A78); war über Tauri schon im Lockfile | 010 E5/E9 |
| `objc2` 0.6, `objc2-foundation` 0.3 (`NSBundle`, `NSError`, `NSString`, `NSURL`), `block2` 0.6 (nur macOS, optional hinter Feature `desktop`) | Rust (Desktop) | macOS-Standard-App prüfen und setzen über `NSWorkspace` + `UTType` (A78); alle drei waren über Tauri schon im Lockfile | A78 |

Übernommen aus files-and-folders-tauri (MIT, gleicher Autor): `opener.rs`, `platform/desktop.rs` (nur `reveal`, 004),
`config_file.rs`, `fs_atomic.rs` (ohne `backup_copy`),
`shared/dialog/modal.ts` + `dialog.service.ts` (gekürzt), `book/rar.rs`, `book/sevenz_header.rs`, Teile von
`book/sevenz.rs` (ohne Passwörter) und die Archiv-Testdateien unter `src-tauri/testdata/archives/`.

Debug-Builds optimieren Decoder und PDF-Renderer trotzdem (`[profile.dev.package.*] opt-level = 3` in `Cargo.toml`,
006): unoptimiert dauert eine PDF-Seite Sekunden.

Entwicklungswerkzeuge ohne Laufzeit-Abhängigkeit (015): `scripts/shelf-slices.py` (Pillow, numpy, `psd-tools` – nur
zum Neu-Erzeugen der Holz-Fragmente aus `Bookshelf.psd`, die PSD liegt nicht im Repo) und `scripts/shelf-compare.py`
(Pillow, numpy, Python-Playwright – optischer Abgleich mit den Referenzfotos).
