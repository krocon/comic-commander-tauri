# Design 018: Dubletten – derselbe Band als anderer Scan, Regeln, Aufräumen, Zwischenergebnis

Auftrag: [`018-dubletten-anderer-scan.md`](018-dubletten-anderer-scan.md). Marc hat die Bearbeitung ohne Rückfragen
beauftragt („selbständig“); das Gate 🛑 entfällt wie bei 010 §8, die Entscheidungen E1–E15 sind hier getroffen und
begründet. Was Marc anders will, steht gesammelt in §7.

## 1. Messung

Die größere Demo-Basis aus „Vor dem Start“ gibt es nicht: der Ordner enthält weiterhin dieselben 82 CBR (13 GB). Die
Tabellen des Prompts sind damit nachgestellt (gleiche Werte, 4 Seiten 235 ms, alle Seiten 4,9 s Rechenzeit je Buch).
Die schweren Fälle sind **künstlich** nachgebildet (`018-messung/src/bin/varianten.rs`: 138 echte Seiten aus 10
Büchern, abgewandelt; pHash gegen das Original):

| Abwandlung | Median | ≤ 8 Bit | ≤ 10 | ≤ 12 | ≤ 16 |
|---|---|---|---|---|---|
| 70 % Größe, JPEG 50 | 0 | 100 % | 100 % | 100 % | 100 % |
| Beschnitt 1 % ringsum | 2 | 100 % | 100 % | 100 % | 100 % |
| Beschnitt 3 % ringsum | 8 | 59 % | 76 % | 91 % | 99 % |
| Beschnitt 4 % links und unten | 12 | 26 % | 49 % | 72 % | 92 % |
| 1° gekippt | 2 | 99 % | 100 % | 100 % | 100 % |
| andere Farben (Gamma, Stich) | 2 | 100 % | 100 % | 100 % | 100 % |
| **Graustufen** | 0 | **100 %** | 100 % | 100 % | 100 % |
| 1 % Beschnitt + 0,5° + Farben + 70 % | 4 | 100 % | 100 % | 100 % | 100 % |
| 3 % Beschnitt + 1° + Farben + 70 % | 8 | 56 % | 78 % | 89 % | 99 % |

Zwei Schlüsse: **T = 12** trägt auch einen kräftig anderen Beschnitt, und **Schwarz-Weiß gegen Farbe ist für den
Vergleich dasselbe Buch** – ebenso eine andere Sprache. Deshalb wird „derselbe Band“ nie von selbst vormarkiert (E6).
**Nicht gemessen:** zwei wirklich unabhängige Scans, lange Serien (1 000+ Bücher), ein NAS (keins eingehängt).

## 2. Entscheidungen

- **E1 Schwellen.** Seite gleich bei ≤ **12** Bit. Mindestens **5** nicht flache Seiten auf beiden Seiten, sonst kein
  Abgleich. *Derselbe Band*: Deckung ≥ **0,80** in beide Richtungen (gemessen: gleich ≥ 0,94, verschieden ≤ 0,15).
  *Enthalten*: ≥ 0,80 nur der kürzeren. *Teilweise*: kürzere ≥ **0,40**. Feste Konstanten in Rust
  (`duplicates::align`), kein Regler: die Lücke zwischen den Gruppen ist groß, und der Aufräum-Job muss dieselben
  Werte benutzen.
- **E2 Lockerer Schlüssel** in Rust (`name_key::loose_key`): alle Klammergruppen weg (außer einer reinen Nummer bis
  drei Ziffern), Wörter wie `Band`/`Vol.`/`Nr.` vor einer Nummer weg, freistehende Jahreszahlen und `c2c` weg, und
  **nach der Bandnummer ist Schluss** – der Titel des Bandes fehlt oft in einem der Namen. Dazu `Series` + `Number`
  aus ComicInfo als zweiter Schlüssel. Die Serien-Heuristik aus 011 bleibt, wo sie ist: ein Kandidat muss nicht
  stimmen, nur billig sein.
- **E3 Veto.** ComicInfo mit anderer Serie/Nummer gilt immer. `other_volume` überstimmt der Abgleich aller Seiten ab
  **0,90** in beide Richtungen; darunter wird aus „derselbe Band“ höchstens „teilweise“. Der Grund des Vetos (vier
  gleiche Anfangsseiten) kommt auf höchstens 0,15.
- **E4 Grenzen.** Je Buch 120 s und 4 GiB übersprungene Daten (`book::Budget`), höchstens 2 000 Seiten; je Buch
  höchstens 32 Partner (sonst wäre ein Verlagslogo als Titelseite ein Quadrat). Was eine Grenze reißt, ist „nicht
  vergleichbar“ und zählt so. Seitenfolgen liegen im selben `duplicates.json` (Hex, ~1 KB je Buch), Grenze jetzt
  128 MiB; wird es zu groß, fallen zuerst die anderen Kategorien weg, dann die Seitenfolgen. Verkleinert dekodieren
  kann die Crate `image` nicht; eine zweite JPEG-Bibliothek ist der Gewinn nicht wert (gelesen werden nur Kandidaten).
- **E5 Regeln** (Reihenfolge, **an**/aus): **vollständiger**, **kein Kopie-Name**, Namensschema (aus, Stil
  einstellbar), **Format**, **Auflösung** (Median, 15 % Toleranz), **ohne Zugaben**, **Seiten** (nur ohne Abgleich),
  **kürzester Pfad**, größere Datei, neuer, älter, ComicInfo. Dazu fest und zuletzt der Schlussentscheid unter
  byte-gleichen. Der gemessene Fall „ein Ur-Scan, einmal überarbeitet und 7 % größer“: die Größe trennt nicht
  (unter der Toleranz), die Fassung **ohne Scanner-Seite** gewinnt.
- **E6 Vormarkieren.** Schalter `duplicates.markScan`, **aus**. Eingeschaltet nur bei ≥ 0,90 in beide Richtungen und
  ohne Lücke in der Mitte, die nur die Kopie füllt. Ein feineres zweites Maß erkennt vielleicht s/w, aber keine
  andere Sprache mit gleichem Bild – es bleibt ein Vorschlag, die Ansicht sagt das.
- **E7 Dubletten-Ordner.** Ein Ordner für alle Kategorien (`duplicates.moveDir`), darunter `relPath`. Beim ersten
  Verschieben legt die App dort eine Merkdatei `.cc-duplicates` ab; **der Scan lässt jeden Ordner mit dieser Datei
  aus** – auf jedem Gerät, auch wenn Desktop und Server dieselbe Freigabe lesen. So darf der Ordner in einer Kategorie
  liegen (im Container oft der einzige Weg, s. E13), muss dann aber beim ersten Mal leer sein. Er darf keine
  Kategorie sein oder enthalten. Ziel belegt → `already_exists`, die Kopie bleibt.
- **E8 Umfang.** Die Suche nimmt optional die Ids der Bücher, die gerade zu sehen sind (offener Ordner oder offene
  Serie) – kein Pfad-Rechnen im Frontend, eine Schnittstelle für beides.
- **E9 Unterschiede** als Text plus „im Leser öffnen“. Die Ansicht der Seiten nebeneinander braucht zwei offene
  Bücher, eine eigene Ansicht und Tastatur: eigener Folge-Prompt.
- **E10 Skript** nur POSIX-`sh`, LF, UTF-8. Bücher mit nicht darstellbarem Namen kennt der Scan nicht. Unter Windows
  werden `\` in den Pfaden zu `/`, damit ein Skript für das NAS nach dem Ersetzen des Präfixes stimmt. PowerShell:
  nicht verlangt, nicht getestet, weggelassen.
- **E11 Teilen.** Ein Branch, vier Schritte in eigenen Commits: D, A, B, C.
- **E12 Reihenfolge der Stufe 1.** Größen-Gruppe für Größen-Gruppe ganz zu Ende, in der Reihenfolge der Bücher. Kein
  zusätzliches Springen auf drehenden Platten: es sind dieselben Lesevorgänge, nur anders sortiert. „Zwischenstand
  ansehen“ gibt es nur über Abbrechen.
- **E13 Schalter im Server.** Eine Variable, `CC_DUPLICATES_MOVE_DIR=<ordner>`. Sie muss nicht in
  `CC_LIBRARY_ROOTS` liegen, aber: zwei eingehängte Ordner sind für den Kernel zwei Dateisysteme, ein Umbenennen
  dazwischen scheitert mit `EXDEV` – auch wenn beide auf derselben Platte liegen. Praktisch liegt der Ordner deshalb
  **in** der eingehängten Sammlung (`/comics/_Dubletten`). Eine zweite Bestätigung über `CC_PASSWORD` hinaus gibt es
  nicht: gelöscht wird nichts, und wer das Passwort hat, sieht die Sammlung ohnehin.
- **E14 Zeit.** In Rust (`duplicates::pace`, reine Rechnung mit künstlicher Uhr): Tempo der letzten drei Minuten,
  gewichtet nach dem, was wirklich zu lesen ist (Bücher aus dem Cache zählen null), nichts vor 10 s und 5 Büchern.
  Phase n von m und Restzeit stehen im Ereignis. Die Toolbar zeigt nur Prozent und Restzeit.
- **E15 Ablage.** Je Skript 32 MiB, höchstens 50 Dateien und 256 MiB in `exports/`; ist sie voll, wird **abgelehnt**
  (`exports_full`) – ein noch nicht ausgeführtes Skript verschwindet nie still. Aufräumen tut der Betreiber.
  „Kopieren“ bis 256 KiB. Ohne `CC_PASSWORD` erlaubt (das Skript enthält nur, was die Oberfläche zeigt).

## 3. Verträge

`DupPhase` + `scanning`; `DupEvent::Progress` + `phaseNo`, `phases`, `remainingMs?`; `Done` + `elapsedMs`.
`DupStats` + `scanned`, `scanNotComparable`, `left { hashing, fingerprinting, scanning? }`.
`Relation`: `identical` · `scan` · `similar` · `contained` · `partial` · `name`.
`DupMember` + `look?` (Nummer der Ähnlichkeits-Gruppe: zwei Bücher mit derselben sind `similar`), `medianWidth?`,
`medianHeight?`. `DupGroup` + `pairs[]`: `{ a, b, verdict, coverA, coverB, gaps[{ at, a, b, pageA, pageB }] }` – je
Paar verglichener Bücher; byte-gleiche vertritt das erste.

Ein Buch steht weiterhin in höchstens einer Gruppe. „Enthalten“/„teilweise“ hängen ein Buch nur an, wenn es keine
eigene Gruppe hat; solche Exemplare entscheidet keine Regel und nimmt kein Aufräum-Weg an.

## 4. Schritte

1. D: Reihenfolge Stufe 1, Teilergebnis, Zwischenspeichern, Zeit – Rust, dann Frontend.
2. A: `align`, Seitenfolgen, lockerer Schlüssel, Zusammenführen, Umfang.
3. B: Regeln, Ansicht.
4. C: Verschieben, Vorschaubilder, Skript, Server.
