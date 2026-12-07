# Design 009 – Einstellungen, Farbschemata, Deutsch/Englisch

> Status: **umgesetzt 07.12.2026** · direkt auf `main` (Marc: „alle offenen Prompts selbständig im main“ – ohne
> Haltepunkt nach dem Design; die Entscheidungen stehen unten) · Auftrag:
> [`009-einstellungen-themes-i18n.md`](009-einstellungen-themes-i18n.md) · Vorlage: legacy §9 ·
> Übernahme: files-and-folders-tauri Designs 013/015 (`settings.rs`, `core/settings/`, `core/i18n/`), gekürzt

## Entscheidungen auf einen Blick

| Nr. | Frage | Entscheidung |
|---|---|---|
| E1 | Default-Theme | **dunkel** wie die Vorlage (Cover wirken besser, `index.html` startet so); dazu `light`, `system` |
| E2 | Eigene Schemata editierbar? | **Nein, nur Auswahl.** Zwei Schemata für Comics kommen dazu: **Papier** (warmes Zeitungspapier, Rot) und **Tusche** (Schwarz für OLED/dunkle Räume, Gelb). Der Live-Editor aus fnf 013 (~1 000 Zeilen) lohnt für fünf Schemata nicht |
| E3 | Ablage | `settings.json` im App-Config-Ordner: `{version: 1, settings: {<schlüssel>: wert}}`, nur Abweichungen vom Default; Schema `settings-schema.json` gemeinsam für Rust und TS (Typ, Grenzen, Default, `scope`). Rust ist die Grenze (`sanitize`): ungültig → verworfen + Warnung, unbekannte Schlüssel einer neueren Version bleiben (≤ 200, ≤ 4 KiB), kaputt → `.bad`, neuere Version → gelesen, nie geschrieben |
| E4 | i18n | ohne Bibliothek (fnf 015 E5): Kataloge `*-texts.ts` (Englisch = Quelle) + `*-texts.de.ts`, `translatable()` liefert einen Proxy auf das Sprach-Signal – Templates und `computed`s folgen ohne Neuladen. Zahlen/Datum/Größen über `core/i18n/format.ts` (`Intl` mit der Locale der Sprache). Aktionen: `label` ist ein Getter auf den Katalog `actions` → Menüleiste, natives Menü und Palette folgen |
| E5 | Server-Modus (016) | Einstellungen haben einen **Geltungsbereich**: `device` (Sprache, Schema, Raster, Leser) bleibt im Browser (`localStorage` `cc.settings`), `app` (Cache-Grenzen, Sidecars, Threads, Auto-Thumbnails) liegt in der `settings.json` des Servers. Ein Tablet und ein PC am selben NAS behalten so je ihren Zoom. In der Desktop-App liegt alles in `settings.json` |
| E6 | Sidecars schreiben (003 E5) | Schalter `covers.writeSidecars`, **Default aus** (legacy §10.2). Ein: jedes neu erzeugte Cover wird zusätzlich als `Band.cbz{suffix}.jpg` neben das Buch gelegt – nie über eine vorhandene Datei, über eine temporäre Datei im selben Ordner (kein halbes Bild). **Nur die Desktop-App**: der Server schreibt nie in die Bibliothek (`Options.library_writes = false`), der Schalter fehlt im Browser |
| E7 | Dialog | ein Modal mit **vertikalen Tabs** (APG, Pfeiltasten wählen den Bereich) und **Suche** über alle Bereiche; jede Änderung wirkt sofort, geschrieben wird entprellt (300 ms) |
| E8 | „Cache leeren“ | Command `clear_cache` (`covers` / `pages` / `all`) statt eines Jobs: Löschen kleiner Dateien dauert Sekunden. Nur Dateien im App-Cache, die die App selbst angelegt hat; Seiten offener Bücher bleiben; nicht, während Thumbnails im Stapel erzeugt werden (`job_running`) |
| E9 | Leser-Einstellungen | Was im Leser gewählt wird (Modus, Zoom, Leserichtung, Regler, Toolbar), **ist** die Einstellung – eine Quelle statt „Default + zuletzt benutzt“. Das alte `localStorage` `cc.reader` wird einmal übernommen |
| E10 | Ansichtszustand je Kategorie (004 E9) | **bleibt in `localStorage`** – Abweichung von „zieht mit 009 nach Rust“: es ist Zustand je Kategorie und Gerät (Position, Filter), keine Einstellung; nach E5 gehörte er im Browser ohnehin dorthin |
| E11 | Export/Import | eine Datei `comic-commander-settings.json` (`{format, version, settings}`), nur die Einstellungen (Kategorien haben ihre eigene Datei und den Import der alten Konfiguration). Desktop: Dialoge des Systems, Rust liest/schreibt; Browser: Download bzw. Dateiauswahl, das Frontend prüft gegen das Schema und teilt nach E5 |

## Einstellungen (Schema)

| Schlüssel | Typ | Default | Bereich | Wirkung |
|---|---|---|---|---|
| `general.language` | `system` · `en` · `de` | `system` | device | Sprache der Oberfläche |
| `appearance.theme` | `dark` · `light` · `system` · `paper` · `ink` | `dark` | device | `html[data-theme]`, Titelleiste des Fensters |
| `grid.titles` | bool | aus | device | Dateiname unter jedem Cover (004 E1) |
| `grid.look` | `grid` · `shelf` | `grid` | device | Darstellung einer Kategorie ohne eigenen Zustand (015 E1) |
| `grid.size` | `category` · `smallest` · `largest` | `category` | device | Cover-Größe einer Kategorie ohne eigenen Zustand |
| `reader.mode` | `single` · `continuous` | `single` | device | E9 |
| `reader.zoom`, `reader.zoomPercent` | Modus, 10–800 | `width`, 100 | device | E9 |
| `reader.rtl`, `reader.zoomSlider`, `reader.toolbarPinned` | bool | aus | device | E9 |
| `reader.preload` | 0–6 | 3 | device | Seiten im Voraus (005 Anforderung 2) |
| `covers.cacheLimitMb` | 256–102 400 | 2 048 | app | Grenze des Cover-Caches (003) |
| `reader.cacheLimitMb` | 256–102 400 | 1 024 | app | Grenze der entpackten Seiten (005) |
| `covers.readSidecars` | bool | an | app | alte Thumbnails neben den Büchern nutzen |
| `covers.writeSidecars` | bool | aus | app | E6 |
| `thumbs.threads` | 0–16 | 0 = automatisch | app | Threads des Stapel-Jobs (007 E3) |
| `thumbs.auto` | bool | aus | app | nach jedem fertigen Scan die fehlenden Cover der Kategorie erzeugen (007 E2) |

Die Größen der Thumbnails bleiben je Kategorie einstellbar (002) – „Standard-Cover-Größe“ wählt, mit welcher davon
eine neue Kategorie beginnt.

## Verträge

| Command | Hülle | Parameter → Rückgabe | Fehler |
|---|---|---|---|
| `load_settings` | beide | – → `LoadedSettings { settings, warnings[], persist }` | – |
| `save_settings` | beide | `settings: Map` → `SettingsWarning[]` | `io`, `permission_denied` |
| `cache_usage` | beide | – → `CacheUsage { coverFiles, coverBytes, pageBooks, pageBytes }` | – |
| `clear_cache` | beide | `what: covers \| pages \| all` → `CacheUsage` | `job_running`, `invalid_path` |
| `export_settings` | Desktop | Speichern-Dialog → Dateiname oder `null` | `io` … |
| `import_settings` | Desktop | Datei-Dialog → `ImportReport { imported, warnings }` oder `null` | `invalid_settings` |
| `set_window_theme` | Desktop | `theme: light \| dark \| system` | – |

`SettingsWarning { code, key, file }` mit `broken`, `unreadable`, `newer_version`, `invalid_value`,
`unknown_dropped`; `file` ist nur ein Dateiname. Neuer Fehlercode `invalid_settings`.

Frontend: `core/settings/` (`SettingsApi`, `SettingsStore`, Modelle, Schema), `core/i18n/` (`i18n.ts`, `format.ts`),
`core/theme/` (`ThemeService`, `color.ts`), `features/settings/` (Dialog, Zeilen, Texte). Aktion `app.settings`
(`Mod+,`).

## Farbschemata

Tokens bleiben in `src/styles.css` (einzige Stelle); je Schema ein Block `:root[data-theme='…']`, `system` =
`:root` (hell) + Media-Query (dunkel). Neu: `--color-grid-focus` und `--color-grid-text` – Markierungen und Text
auf dem Grund des Rasters, der in jedem Schema dunkel ist (vorher hatte der Fokusrahmen im hellen Schema 2,6 : 1).
Die Zahl am Serienstapel ist im dunklen Schema jetzt Weiß auf `#0074ad` (vorher `#0098db`, 3,2 : 1).
`--ge-table-*` steht nur noch in `src/styles/ge-table-theme.css`.

`theme.spec.ts` liest `styles.css` und prüft: jedes Schema setzt jedes Farb-Token, der dunkle Block der Media-Query
ist das dunkle Schema, und 21 Paare Text/Grund halten WCAG AA (4,5 : 1; Markierungen 3 : 1).

Kein Aufblitzen beim Start: `main.ts` setzt vor Angular das Schema der letzten Sitzung (`localStorage` `cc.theme`).

## Tests

- **Rust** (`settings.rs`, `app.rs`, `cover/sidecar.rs`, Server `api.rs`): Schema = Kopie des Frontends, sanitize
  (Bereich, Typ, unbekannt, Grenzen), fehlende/kaputte/zu große/nicht-UTF-8/neuere Datei, Export/Import samt
  feindlicher Dateien (Größe, Format, Version, 5 000 Ebenen tief), Kern: speichern → wirkt auf Cover-Dienst
  (Sidecars lesen an/aus), Sidecars schreiben nur auf Wunsch und nie vom Server, nie über eine Datei, hängender
  Link, Ordner ohne Schreibrecht, Caches messen/leeren (Bibliothek und Scan-Cache unberührt), nicht während des
  Jobs; Server: Commands, Grenzen, Desktop-Commands fehlen.
- **Frontend**: Store (Entprellen, Rückfall auf Default, nie eine ungelesene Datei überschreiben, Gerät/Server im
  Browser, Export/Import als Text), Katalog-Vollständigkeit (jeder Schlüssel, gleiche Signatur, kein englischer Rest,
  jede Aktion, kein Text außerhalb der Kataloge), Umschalten zur Laufzeit (Texte, Aktionen, Fehler, Zahlen, Datum,
  Menü), Kontraste, Theme-Dienst, Dialog (Tabs, Suche, Zahlenfeld, Reset, Cache, Export/Import in beiden Hüllen,
  Warnungen), Leser ↔ Einstellungen, Übernahme von `cc.reader`, Raster-Vorgaben, Titel unter Covern,
  Auto-Thumbnails.

## Abweichungen vom Auftrag

- „Cache leeren (Job)“ ist ein Command (E8).
- Der Ansichtszustand je Kategorie zieht nicht nach Rust (E10); der Kürzel-Editor (008 E2) bleibt Folge-Idee.
- Parallelität: die Einstellung gilt für den Stapel-Job; der Pool für einzelne Cover beim Scrollen bleibt bei
  min(4, Kerne − 1) (wird beim Start angelegt).

## Review 07.12.2026 (zusammen mit 010, `010-duplikate.design.md` §10)

- **Cache leeren / Trimmen** (E8): fasste alles unter `covers/` und `pages/` an – jetzt nur Einträge mit dem
  Namensmuster der App und nur, wenn die Ordner keine Links sind.
- **Sidecars** (E6): geschrieben wird `Band.cbz{suffix}.jpg` (eigener Name je Buch), eigener Temp-Name je Aufruf;
  der Schalter wird nie aus einem Import übernommen (Warnung `not_imported`); `Options.library_writes` ist ohne
  ausdrückliche Angabe `false`.
- **Server**: Start wird abgelehnt, wenn sich `CC_CONFIG_DIR`/`CC_CACHE_DIR` und `CC_LIBRARY_ROOTS` überschneiden.

## Fortschritt

- 07.12.2026: Rust (Schema, Datei, Kern, beide Hüllen), Frontend (i18n, Kataloge en/de, Store, Schemata, Dialog,
  Leser/Raster/Jobs angebunden), Tests grün.
