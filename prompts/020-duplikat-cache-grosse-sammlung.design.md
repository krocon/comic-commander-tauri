# Design 020 (Teil A): Der Duplikat-Cache hält eine große Sammlung

> Auftrag: [`020-duplikat-cache-grosse-sammlung.md`](020-duplikat-cache-grosse-sammlung.md), nur **Teil A**. Teil B
> (weniger Kandidaten) bekommt nach der Messung einen eigenen Abschnitt.
> Status: **Entwurf, wartet auf Marcs Freigabe** · 28.12.2026 · noch kein Code geändert.

## 1. Bestand

| Baustein | Heute | Folge |
|---|---|---|
| `duplicates/cache.rs` `save_within` | eine Datei für alle Kategorien, ≤ 128 MiB; zu groß → andere Kategorien weg, dann **alle** Seitenfolgen, Datei ersetzt | muss neu |
| `duplicates/cache.rs` `load` | liest alle Kategorien, auch unbeteiligte; zu groß oder kaputt → alles `.bad` | muss neu |
| `DupCache::get/update`, `Known`, `Key`, Prüfung je Eintrag (`fp_from_json`, `seq_from_json`) | – | bleibt; die Suche (`mod.rs`, `titles.rs`) merkt nichts |
| `jobs/duplicates.rs` | alle 3 min Arbeitszeit und bei Pause: ganzer Cache kopiert, ganze Datei neu; Fehler verschluckt | Takt bleibt, Umfang und Meldung ändern sich |
| `fs_atomic::write_atomic`, `is_real_dir`, `is_hex_name`, `platform::rename_noreplace`, `fnv64` | – | wird benutzt |

## 2. Messung

Nachgebaute Einträge gleichen Formats, Pfade ~110 Zeichen, Release-Build, **lokale SSD im Container** – nicht das NAS.

| | Marcs Größe: 102 090 Bücher, 52 635 mit Seiten, je 60 | Vorgabe: 200 000 Bücher, alle mit 100 Seiten |
|---|---|---|
| eine Datei (heute) | **94 MiB** | 398 MiB – über der Grenze |
| jedes Zwischenspeichern heute | 94 MiB, 0,18 s | – |
| **Zwischenspeichern neu** (260 Bücher ≈ 3 min in Phase 4) | **0,4 MiB, 1 ms** | 0,5 MiB, 1 ms |
| alles neu schreiben, in Teilen zu 2 000 | 0,18 s | 0,66 s |
| Laden aus einer Datei | 0,30 s, Spitze 192 MiB | 1,2 s, 800 MiB |
| **Laden aus Teilen** | 0,39 s, Spitze **106 MiB** | 1,0 s, **418 MiB** |

JSON genügt also; ein Binärformat brächte nur etwa die halbe Größe.

**Gegen die Empfehlung im Prompt (E1):** 256 Teile nach Hash des Pfads erfüllen A4 nicht. 260 neue Bücher verteilen
sich zufällig auf ~160 der 256 Teile – jedes Zwischenspeichern schriebe wieder weit über die Hälfte.

## 3. Entscheidungen

- **E1 Aufbau: anhängen statt ersetzen.** Je Kategorie ein Ordner, darin nummerierte Teile, die nach dem Schreiben nie
  geändert werden. Ein Zwischenspeichern schreibt **nur die seit dem letzten Mal geänderten Einträge** als neues
  Teil. Beim Laden gelten die Teile in der Reihenfolge ihrer Nummer, das spätere gewinnt.

  ```
  <app cache>/duplicates/<fnv64 der Kategorie-Id, 16 Hex>/00000001.json
                                                         /00000002.json …
  ```

  Verworfen: Grenze nur anheben (jedes Mal alles schreiben, verschiebt das Problem), Teile nach Hash (s. o.), SQLite
  (neue Abhängigkeit mit C-Code, ohne dass ihr Nutzen gebraucht wird).
- **E2 Format: JSON** wie bisher, je Teil `{ version, category, entries }`. Ein Teil endet bei 2 000 Einträgen oder 8 MiB;
  gelesen werden höchstens 32 MiB. `category` muss zum Ordner passen (Hash-Kollision → Ordner gilt als leer).
- **E3 Aufräumen („verdichten“)** am Ende eines Laufs, wenn es mehr als 64 Teile sind oder über ein Viertel der
  Einträge überholt ist: gültigen Stand vollständig in **neue** Teile mit höheren Nummern schreiben, **danach** nur die
  geladenen und selbst geschriebenen alten löschen. Stirbt der Prozess dazwischen, liegt beides da und das Neue
  gewinnt. Teile, die ein zweites Fenster (Windows/Linux) inzwischen schrieb, bleiben unberührt; die Nummer wird mit
  `rename_noreplace` belegt, bei Kollision die nächste.
- **E4 Grenze: 1 GiB** für alle Kategorien zusammen, das ist gut das Doppelte der Vorgabe für eine Kategorie. Geprüft
  beim Schreiben, in dieser Reihenfolge:
  1. verdichten;
  2. andere Kategorien löschen, die am längsten unbenutzte zuerst;
  3. Seitenfolgen einzeln weglassen: zuerst die, die dieser Lauf nicht brauchte, sonst von hinten in der Reihenfolge
     der Pfade – nur bis es passt;
  4. Teil-Hashes und Fingerabdrücke zuletzt: passen selbst sie nicht, wird nichts geschrieben und der alte Stand bleibt.
- **E5 Übernahme aus 1.4.3.** Gibt es `duplicates.json`, wird sie mit den bisherigen Prüfungen und der bisherigen Grenze
  gelesen; **alle** noch vorhandenen Kategorien werden als Teile geschrieben, erst dann wird sie gelöscht. Bis dahin gilt sie
  als ältester Stand, vorhandene Teile gewinnen. Scheitert das Schreiben, bleibt sie liegen. Kaputt → `.bad` wie bisher.
- **E6 Rückweg auf 1.4.3:** die alte Version fängt mit leerem Cache an. Steht in den Release-Notes.
- **E7 Kaputtes Teil:** nur dieses wird `.bad`, der Rest gilt. Unlesbar (Rechte, Netz): liegen lassen, nicht verdichten.
- **E8 Meldung.** `DupStats` bekommt `cacheKept: 'all' | 'partly' | 'none'` – gemeint ist der Stand nach dem letzten
  Schreiben des Laufs. Hinweis im Ergebnis neben den vorhandenen („… konnte nicht gelesen werden“), nur wenn nicht `all`:

  | | Englisch | Deutsch |
  |---|---|---|
  | `partly` | The search could not remember everything it read – the next one reads some books again. | Die Suche konnte sich nicht alles merken – die nächste liest einige Bücher noch einmal. |
  | `none` | The search could not save what it read – the next one starts over. | Die Suche konnte nichts speichern – die nächste fängt von vorn an. |

  `none` heißt: in diesem Lauf wurde Neues gelesen, aber nichts davon gespeichert. Kein Pfad, keine Ursache im Text.
- **E9 „Cache leeren“** bleibt, wie es ist: der Duplikat-Cache gehört nicht dazu (er kostet Stunden, nicht Platz).
- **E10 Speicher.** Zwischenspeichern kopiert nur die geänderten Einträge, nicht mehr den ganzen Cache; andere Kategorien
  werden gar nicht mehr geladen.

Unverändert: Gültigkeit je Dateizustand (`Key`), Bücher außerhalb des Scans fallen heraus (beim Verdichten),
Ordner gelöschter Kategorien werden entfernt (nur echte Ordner mit 16 Hex-Zeichen, nie über Links), der Löschjob
liest den Cache nie.

## 4. Schnittstellen

```rust
impl DupCache {
    pub fn load(cache_dir: &Path, category_id: &str) -> DupCache;      // samt Übernahme (E5)
    pub fn get(&self, path: &str, key: &Key) -> Option<&Known>;        // wie heute
    pub fn update(&mut self, path: &str, key: &Key, f: impl FnOnce(&mut Known)); // merkt sich „geändert“
    pub fn take_changed(&mut self) -> Changed;                         // kurz unter dem Lock
    pub fn put_back(&mut self, changed: Changed);                      // Schreiben misslang: nächstes Mal wieder
}
pub struct Store { … }   // Ordner, nächste Nummer, bekannte Teile, Grenzen (im Test klein)
impl Store {
    pub fn append(&mut self, changed: &Changed) -> io::Result<()>;     // Zwischenspeichern
    pub fn finish(&mut self, cache: &DupCache, listed: …, live: …) -> Kept; // Verdichten, Grenze, Aufräumen
}
pub enum Kept { All, Partly, None }                                    // = TS 'all' | 'partly' | 'none'
```

`duplicates/cache.rs` behält Einträge und Prüfungen, das Schreiben kommt nach `duplicates/cache/store.rs`. Keine neuen
Commands, keine neue Abhängigkeit.

## 5. Tests (zuerst, rot)

1. Seitenfolgen über der (kleinen) Grenze: heute alle weg, danach nur die überzähligen; Meldung `partly`.
2. Übernahme einer 1.4.3-Datei mit zwei Kategorien; Suche danach öffnet kein Buch; Schreiben scheitert → alte Datei bleibt.
3. Zwischenspeichern schreibt nur Geändertes (Anzahl und Größe der Teile), misslungenes wird nachgeholt.
4. Abbruch an jeder Stelle des Verdichtens: vollständiger Stand ladbar.
5. Teil kaputt, abgeschnitten, zu groß, falsche Kategorie, falscher Name: nur dieses fehlt.
6. Zwei Schreiber zugleich: nichts wird ersetzt, nichts Fremdes gelöscht.
7. Gelöschte Kategorie, verschwundene Bücher, Link statt Ordner (Ziel bleibt unberührt).
8. Job: stirbt mitten in Phase 4 → nächster Lauf öffnet nur den Rest; Ordner nicht beschreibbar → Ergebnis da, `none`.
9. Menge (`#[ignore]`, mit Messwerten): 200 000 × 100 Seiten plus zweite Kategorie, vollständig geladen.
10. Frontend: Hinweis bei `partly`/`none`, keiner bei `all`; beide Kataloge.

## 6. Ablauf

Phase 2 (Rust) und 3 (Frontend, nur DTO und zwei Texte) je ein Commit; danach Ende-zu-Ende mit der Server-Binary:
Suche, Prozess in Phase 4 hart beenden, neu starten, zählen, wie viele Bücher noch geöffnet werden – und dasselbe mit
einer von 1.4.3 geschriebenen Datei. Nicht prüfbar hier: Marcs NAS.

## Fortschritt

- [x] Phase 1: Bestand, Messung, Entwurf
- [ ] Freigabe
- [ ] Phase 2 Rust · [ ] Phase 3 Frontend · [ ] Phase 4 Ende-zu-Ende · [ ] Phase 5 Doku · [ ] Phase 6 Abschluss
