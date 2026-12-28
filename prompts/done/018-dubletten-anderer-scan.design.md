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
  Kategorie sein oder enthalten. *Umgesetzt strenger:* leer oder gekennzeichnet muss er **überall** sein, nicht nur in
  einer Kategorie; er darf kein Link sein und nicht mit Konfiguration oder Cache überlappen. Ziel belegt → `already_exists`, die Kopie bleibt.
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
`start_find_duplicates` + `bookIds?` (E8). `DedupeEvent::Done` + `coversLeft`. Neu: `start_move_duplicates`,
`dedupe_script`, `save_dedupe_script` (Desktop), `store_dedupe_script` (Server), `AppInfo.duplicatesMoveDir`
(Server mit Schalter), Einstellungstyp `path` für `duplicates.moveDir` (nie importiert, `BY_HAND`). Fehlercodes:
`already_exists`, `other_drive`, `read_only`, `move_failed`, `invalid_move_dir`, `exports_full`, `export_too_large`,
`invalid_export`.

Ein Buch steht weiterhin in höchstens einer Gruppe. „Enthalten“/„teilweise“ hängen ein Buch nur an, wenn es keine
eigene Gruppe hat; solche Exemplare entscheidet keine Regel und nimmt kein Aufräum-Weg an.

## 4. Schritte

1. D: Reihenfolge Stufe 1, Teilergebnis, Zwischenspeichern, Zeit – Rust, dann Frontend.
2. A: `align`, Seitenfolgen, lockerer Schlüssel, Zusammenführen, Umfang.
3. B: Regeln, Ansicht.
4. C: Verschieben, Vorschaubilder, Skript, Server.

## 5. Umsetzung – was sich gegenüber §2 geändert hat

- **Vorschaubilder** (`duplicates::covers`): ein Bild geht mit, wenn kein bleibendes Buch desselben Ordners auf
  dieselbe Datei schaut – jede Endung, Groß-/Kleinschreibung und NFC/NFD egal. Was nicht mitgehen kann, bleibt und wird
  gezählt (`coversLeft`); das Buch gilt trotzdem als entfernt.
- **Links werden nicht verschoben** (`move_failed`): ein Link im Dubletten-Ordner zeigte ins Leere oder auf das
  behaltene Exemplar.
- **Skript**: vergleicht Inodes, prüft das behaltene Buch nach jedem Schritt und hält an, wenn es fehlt; ein nicht
  leeres Ziel ohne Merkdatei lehnt es ab, sonst legt es sie an. Auch Namen mit Bidi-Zeichen bleiben draußen.
- **Browser ohne Schalter**: die Exemplare lassen sich jetzt trotzdem markieren – die Auswahl ist die Grundlage des
  Skripts. Die eigenen Wörter „würde bleiben“/„überzählig“ aus 010 sind deshalb weg.
- **Pfad kopieren** im Browser über `http://` meldet jetzt den Grund statt „Something went wrong“.

## 6. Prüfung

**Checks** (26.12.2026, macOS): `cargo test --workspace` 432 bestanden (386 + 46), 6 übersprungen; der übersprungene
Test „anderes Laufwerk“ lief mit einem eigenen APFS-Image; clippy, fmt, 586 Frontend-Tests, lint, format und Build
sauber. `pnpm check` bricht nur bei `notices:check` ab (Eigenheit des pnpm-Stores auf diesem Mac) –
`THIRD-PARTY-NOTICES` ist für `libc` deshalb **nicht geprüft**.

**Ende zu Ende** gegen den Server auf einer APFS-Kopie der Demo-Sammlung (82 Bücher):

- 4 Gruppen mit 16 Büchern, alle mit den Default-Regeln entschieden, kein fremdes Buch.
- Skript mit ersetztem Präfix auf einer zweiten Kopie: 12 Bücher und 24 Vorschaubilder in 0,55 s, Prüfsummen
  vollständig, der zweite Lauf ändert nichts.
- Verschieben im Server: dieselben 36 Dateien, Prüfsummen vollständig; Seite mitten im Lauf neu geladen → Fortschritt
  und Ergebnis kommen wieder. Eine vollständige Suche danach findet nichts mehr.
- Start mit falschem Schalter (ohne Passwort, Ordner fehlt, nicht leer, Link): Code 2 mit Grund.

**Zeiten**

| Lauf | Zeit |
|---|---|
| 82 Bücher ohne / mit Cache | 17,6 s / 52 ms |
| 246 Bücher, 222 davon Kandidaten, ohne Cache | 387 s, davon 357 s Seitenabgleich (1,6 s je Kandidat) |
| Hart beendet nach 200 s bei 97 von 222 | der nächste Lauf steht nach 6 s bei 85: 12 Bücher neu |

Hart beendet vor den ersten drei Minuten ist noch nichts gespeichert (gemessen bei 18 s und 75 s).

**Restzeit** im Seitenabgleich, gesagt / wirklich (s): 370/347 bei 3 %, 304/315 … 220/217 bei 39 %, 138/131 bei 63 %,
88/88 bei 75 %, 57/45 bei 88 % (28 % daneben – nebenher lief ein Testlauf). Erste Angabe nach 10 s.

**Hochrechnung auf 79 300 Bücher** (gerechnet, nicht gemessen): Fingerabdrücke höchstens 0,12 s je Buch → bis 2,7 h.
Der Seitenabgleich hängt am Anteil der Kandidaten, den niemand kennt; bei 20 % (wie in der Demo) 15 900 Bücher × 1,6 s
≈ 7 h, und es werden rund 2,5 TB gelesen – über Gigabit allein gut 6 h. Einmalig; danach kommt alles aus dem Cache.

**Review** (eigener Agent). Behoben, je mit Test:

- H1: „Ohne Zugaben“ zog ein Buch vor, dem die letzten Seiten fehlen oder das kaputte Seiten hat. Jetzt zählen an den
  Enden nur bis zu zwei Seiten als Zugabe, mehr gilt als „fehlt“; kaputte Seiten stehen am Exemplar (`broken`) und
  zählen dagegen; ungesehen markiert wird nie gegen ein schlechteres Exemplar, und der Job lehnt es ab.
- M1: Im Teilergebnis sind Paare, deren Seiten noch niemand verglichen hat, gekennzeichnet (`open`) und nie markiert.
- M2: Fehler des Laufwerks und Zeitlimits beim Rendern sind keine kaputten Seiten mehr und werden nicht gemerkt.
- M3: Eine Kategorie auf dem Dubletten-Ordner sperrt nur das Verschieben, nicht den nächsten Serverstart.
- M4: Das Skript lässt Exemplare liegen, wenn das Ziel auf einem anderen Laufwerk liegt (`df -P`).
- N3: Eine neue Suche versteckt den laufenden Aufräum-Job nicht mehr.

N1 danach nach Marcs Entscheidung geschlossen (§7). Bewusst offen: N2: ein zwischen Buch und Bild unterbrochenes Skript lässt das Bild liegen. N4: nach dem
Neuladen kennt der Lauf seine Kategorie nicht – steht gerade eine andere offen, frischt die richtige erst beim Öffnen
auf. N5: die 120 s je Buch enthalten Wartezeit neben der Bild-Erzeugung. N6: die kurze Phase „Gruppieren“ lässt sich
nicht abbrechen.

**Nicht geprüft:** Docker (Dienst lief nicht), Unraid und NAS, zwei unabhängige Scans, Windows und Linux, das Skript
mit BusyBox/GNU-Werkzeugen (nur `dash -n` und BSD), das echte Desktop-Fenster.

## 6a. Nachtrag: Phase 2 liest keine ganzen Dateien mehr (27.12.2026)

Auf Marcs Server hatten 30 061 von 107 491 Büchern dieselbe Größe wie ein anderes; sie ganz zu lesen hätte über sechs
Stunden gedauert. Jetzt reichen Größe, die ersten und die letzten 64 KiB. Die Bytes vergleicht ohnehin, wer eine Kopie
wegnimmt (Job und Skript). Folge: Eine beschädigte Kopie, die nur in der Mitte abweicht, steht als „identisch“ da, wird
aber nie weggenommen. Von solchen Zwillingen liest die Suche nur einen; das Skript vergleicht die anderen deshalb erst
mit diesem (`RemoveCopy.twin`), der Job liest jede Kopie selbst.

## 6b. Nachtrag: Phase 3 öffnet weniger, Phase 5 rechnet billig zuerst (27.12.2026)

Anlass: 107 491 Bücher, Phase 3 mit 9 h 20 min Restzeit (0,37 s je Buch, meist Warten auf das Laufwerk). Gemessen im
Container, Seiten 1988 × 3056 bzw. gerechnete Hashes; **nicht** auf Marcs Server.

**Phase 3** (`duplicates::titles`)

- **ZIP auflisten** aus dem zentralen Verzeichnis (`by_index_data`): 200 Seiten = 5 Lesezugriffe statt 208 und 5
  Sprünge statt 406. Hilft auch Covern, ComicInfo und Leser. RAR hat kein solches Verzeichnis (rund 400 Zugriffe).
- **Runde 1** kennt je Buch nur die Titelseite: aus dem Such-Cache, sonst aus dem **Cover im App-Cache** (ohne das
  Buch zu öffnen), sonst aus dem Buch. Der Hash aus dem Cover 200 × 300 lag bei 89 echten Seiten 0–2 Bit neben dem
  der Seite → `GUESS_BITS` = 2 kommt auf jede Schwelle.
- **Runde 2** öffnet, wessen Cover einem anderen ähnelt oder wer einen Namensschlüssel oder die Bytes teilt. Was in
  einer Gruppe steht, kommt immer aus dem Buch selbst.
- **Runde 3** liest die Seiten 2–4 nur, wo Titelseite, Form und Seitenzahl zu einem anderen Buch passen. Der Abstand
  ist der größte der Seiten: alle anderen können nicht ähnlich sein, die Gruppen bleiben gleich (Test
  `reading_less_finds_the_same`).
- 132 Bücher: 8,3 s → 4,3 s ohne Cover, 3,0 s mit Covern (46 geöffnet), gleiche 12 Gruppen.

Preis: (1) Ein Buch, dessen Seiten 2–4 kaputt sind, wird nur noch gemeldet, wenn sie gebraucht werden. (2) Das Cover ist
nicht immer die erste Seite (`cover.jpg` geht vor): Heißen in zwei Ausgaben Buch **und** Seiten anders, bleibt das Paar
unentdeckt – falsch zugeordnet wird nie. (3) Ein Abbruch in Phase 3 zeigt noch keine „ähnlichen“ Bücher. (4) Sidecars
zählen nicht als Cover: ihr Bild hat jemand anders gemacht.

**Phase 5**: `phash::cluster` fragte je Paar zuerst nach den Namen (`other_volume`, 3–4 µs) und dann nach den Hashes.
Der Index liefert bei 107 491 Büchern 373 Mio. Paare: hochgerechnet 28 min auf einem Kern (20 000 Bücher: 58 s
gemessen), ohne Anzeige und Abbruch. Jetzt zuerst die Hashes: 9 s, gleiches Ergebnis. Der Rest der Phase ist klein: Kandidatenpaare
3 s, Abgleich zweier Bücher mit 200 Seiten 0,1 ms.

**Phase 4**: §6c.

## 6c. Nachtrag: Phase 4 dekodiert weniger (27.12.2026)

Gemessen: ein Buch mit 200 Seiten (177 MB, schon im Speicher) kostet 6,2 s, davon 0,2–0,3 s Lesen – der Rest ist
Dekodieren.

- **Nur Graustufen** (`cover::image::decode_grey`, `zune-jpeg` direkt; alles andere als YCbCr/Grau fällt auf `decode`
  zurück): 29,9 → 16,7 ms je Seite. Nur in Phase 4 und in der Nachprüfung des Löschjobs; Fingerabdruck und Cover-Hash
  bleiben, wie sie sind. Der Hash weicht bei 89 Seiten um 0–6 Bit vom alten ab; echte Scan-Abwandlungen gegen
  alte Hashes aus dem Cache: höchstens 6 Bit, Schwelle 12 – der Cache bleibt gültig.
- **Gleiche Seitendaten nur einmal dekodieren** (`pages::Seen`, SHA-256 der Bytes): Bücher mit derselben Titelseite liest
  ein Thread nacheinander (`batches`, höchstens 8). Hilft bei umgepackten Büchern und wiederholten Scanner-Seiten.
- 18 Bücher (6 × Original, umgepackt, anderer Scan; je 50 Seiten): Phase 3 und 4 zusammen 12,6 s → 5,0 s, gleiche
  Gruppen, gleiche Deckung.

**Verworfen: Prüfsummen aus dem Archiv-Verzeichnis statt Lesen** (Idee aus §6b). Ein beschädigtes Buch hat ein heiles
Verzeichnis. Das Skript auf dem Server vergleicht bei „anderer Scan“ nur Größen und verlässt sich auf die Suche; andere
Scans sind vorgemarkt. Es könnte das heile Buch wegräumen und das kaputte behalten. Darum wird jede Seite weiter gelesen
(Test `a_damaged_copy_with_a_sound_directory_is_told_apart`).

Offen: mehr als 4 Leser bzw. 3 Decoder auf Rechnern mit vielen Kernen (heute halbe Kernzahl, höchstens 4) – ein Tausch
gegen die Reaktion der übrigen App, nicht ohne Messung auf dem NAS.

> **Seit Design 020** liegt der Cache in Teilen je Kategorie (E4: „Grenze jetzt 128 MiB“ gilt nicht mehr).

## 7. Offen für Marc

- ~~Skript auf dem Server ablegen ohne Passwort~~ (N1): **Marc, 26.12.2026: nur mit `CC_PASSWORD`.** Ohne Passwort gibt
  es den Befehl nicht (404) und den Knopf nicht; der Download bleibt.
- **Vormarkieren anderer Scans** ist aus (E6). Mit `duplicates.markScan` markiert die App ab 90 % Deckung.
- **Unraid-Vorlage** (`krocon/unraid-templates`): Feld für `CC_DUPLICATES_MOVE_DIR` fehlt; Abnahme: `docs/unraid.md`.
- **Webseite** (`site/`): beschreibt 1.1.1 („der Server zeigt Duplikate nur“); mit dem Release anpassen.
