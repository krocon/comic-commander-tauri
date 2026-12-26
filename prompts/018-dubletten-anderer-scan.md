# Prompt 018: Dubletten – derselbe Band als anderer Scan, Regeln, Aufräumen, Zwischenergebnis

> Braucht: 010 (Duplikate), 011 (Serie/Nummer), 016 (Server) · Umfang: L · Branch `feat/dubletten-anderer-scan`
> Gemeinsame Regeln: [`000-arbeitsweise.md`](000-arbeitsweise.md). Vorgänger-Design (zuerst lesen):
> [`done/010-duplikate.design.md`](done/010-duplikate.design.md) – E1 Regeln, E2 Fingerabdruck, E5 Stufen, E9 Löschjob,
> §9 „Bekannte Grenzen“, §10 Review. Messwerkzeug und Zahlen dieses Auftrags: [`018-messung/`](018-messung/).

## Ziel

Die Duplikatsuche aus 010 findet **denselben Band in zwei verschiedenen Scans** (andere Auflösung, anders
geschnittene Seiten, Scanner-Seite am Ende), sagt je Exemplar, **was ihm fehlt oder was es mehr hat**, entscheidet
auch bei byte-gleichen Dateien von selbst, **welches bleibt**, und räumt so auf, wie es zu Marcs Sammlung passt
(79 300 Bücher, zum großen Teil auf dem NAS): in den Papierkorb, **in einen Dubletten-Ordner** oder als **Skript zum
selbst Ausführen**. Der Server (Unraid) löscht weiterhin nie ein Buch: dort gibt es das Skript und – nur wenn der
Betreiber es am Container ausdrücklich einschaltet – das Verschieben in den Dubletten-Ordner. Und weil ein
Lauf über so viele Bücher Stunden dauert: **Abbrechen zeigt, was bis dahin gefunden ist**, und ein Neustart mitten im
Lauf kostet höchstens ein paar Minuten Arbeit.

## Befund (Messung 26.12.2026, `018-messung/`)

Demo-Sammlung auf Marcs Mac: `~/FilmeOut.nosync/_todo/comics` (82 CBR, 13 GB, **nur lesen**). Im Ordner
`Die rote Kaiserin` liegt jeder der vier Bände viermal: zwei verschiedene Scans, jeder davon zweimal byte-gleich unter
anderem Namen (`Die rote Kaiserin 01 (Verlag 2000).cbr` = `Die_rote_Kaiserin_01_(Verlag_2000).cbr`, und
`… 01 (c2c) (Verlag) (2000) (Gruppe X).cbr` = `… (Gruppe-X).cbr`).

| Was | Ergebnis heute (Code von 010) |
|---|---|
| Stufe 1 identisch | 8 Paare gefunden ✔ – aber **alle 8 bleiben „unentschieden“**: Format, Auflösung, Seiten und sogar die Länge von `relPath` sind gleich, keine Regel trennt (`dup-rules.ts`) |
| Stufe 2 ähnlich | **0 Treffer.** Titelseiten der beiden Scans: Abstand 0 von 64 Bit. Aber der eine Scan beginnt `01`, `02-03`, `04` (leer), `05`, der andere `001`, `002-04`, `005`, `006` – ab der dritten Stichprobe werden verschiedene Seiten verglichen (leer gegen bedruckt → `distance` = `None`) |
| Stufe 3 Name | **0 Treffer.** `die rote kaiserin 1 splitter 2000` ≠ `die rote kaiserin 1 c2c 2000` (Klammern mit Ziffer bleiben im Schlüssel, 010 E6) |
| Löschen | die Vorschaubilder der Vorlage neben dem Buch (`Band.jpg`, `Band_xl.jpg`, `cover::sidecar`) bleiben verwaist liegen |
| Abbrechen | `Done { cancelled: true }` kommt **immer mit leerer Gruppenliste** (`duplicates::search` → `cancelled(…)`), obwohl die Ansicht dafür schon den Text „das Ergebnis ist nicht vollständig“ hat. Marcs Lauf im Browser: Stufe 1 nach langer Zeit bei 20 386 von 38 195, die längste Phase (jedes Buch öffnen) noch davor |
| Cache | wird nur am Ende eines Laufs geschrieben (fertig oder abgebrochen, `jobs/duplicates.rs`) – stirbt der Container mittendrin, ist alles Gelesene weg |

**Abgleich aller Seiten** (pHash jeder Seite, flache Seiten weggelassen, längste gemeinsame Teilfolge in
Lesereihenfolge; zwei Seiten gelten als gleich bei ≤ T abweichenden Bit; Deckung = Treffer / Seiten der kürzeren
bzw. der längeren Folge) über alle 2 701 Paare der 74 verschiedenen Inhalte:

| T | derselbe Band, anderer Scan (4 Paare) | verschiedene Bücher (2 697 Paare, darunter 39 Bände *einer* Serie) |
|---|---|---|
| 8 | 0,62 · 0,86 · 0,96 · 0,98 | höchstens 0,10 |
| 10 | 0,82 · 0,98 · 1,00 · 1,00 | höchstens 0,12 |
| 12 | 0,96 · 1,00 · 1,00 · 1,00 | höchstens 0,15 |

Titelseite allein: derselbe Band 0 Bit, verschiedene Bücher mindestens 14 Bit – sie taugt als **Kandidatenfilter**.
Kosten (M-Serie-Mac, lokale SSD, CBR mit ~54 Seiten zu 2 MB): Fingerabdruck der ersten vier Seiten 0,26 s, alle
Seiten 5,8–6,7 s Rechenzeit je Buch (ein großes Buch 48 s). Für 79 300 Bücher wären alle Seiten ≈ 25 Stunden auf
sechs Kernen, und jede Datei würde ganz gelesen – **der volle Abgleich geht nur für Kandidaten**.

**Was die Messung nicht zeigt:** Die vier Paare stammen sichtbar aus *demselben* Ur-Scan (gleiche Druckpunkte im
Ausschnitt): die größere Fassung ist eine Überarbeitung – 1920 → 2048 px skaliert (7 %), Weiß gesäubert,
Scanner-Seite entfernt, JPEG-Qualität 98 statt 94, 34 % mehr Bytes ohne mehr Detail. „Größere Auflösung“ ist hier also
kein „besser“. Zwei wirklich unabhängige Scans (anderer Scanner, anderer Beschnitt, andere Farben) liegen weiter
auseinander und sind **nicht gemessen** – Marc stellt dafür eine größere Demo-Basis bereit (s. „Vor dem Start“).

## Vor dem Start

1. Marc nach der **größeren Demo-Basis** fragen und sie mit `018-messung/` vermessen, bevor das Design Schwellen
   festlegt. Gebraucht werden vor allem die schweren Fälle:
   - derselbe Band von zwei verschiedenen Scannern (anderer Beschnitt, andere Farben, gekippt);
   - CBZ oder PDF gegen CBR; ein Exemplar mit fehlenden Seiten; ein kaputtes Exemplar;
   - Doppelseiten einmal geteilt, einmal als ein Bild;
   - Einzelband gegen Sammelband/Gesamtausgabe;
   - **dieselben Zeichnungen, anderer Inhalt**: andere Sprache, Schwarz-Weiß gegen Farbe, neu kolorierte Ausgabe,
     zensierte Fassung (010 §9: 32 × 32 Graustufen sehen Farbe und kleinen Text nicht);
   - ein- bis zweitausend Bücher aus langen Serien, um Fehltreffer zu zählen.
2. Die Tabellen oben mit dem Werkzeug nachstellen (`cargo run --release -- <ordner> <aus.jsonl>`, dann
   `python3 auswerten.py <aus.jsonl> 'Kaiserin[ _](\d+)'`). Die Ergebnisdateien (`*.jsonl`) enthalten Dateinamen aus
   Marcs Sammlung: **nicht einchecken** (stehen in `018-messung/.gitignore`), ins Design nur Zahlen und Muster.

## Anforderungen

### A – Stufe „anderer Scan“

1. **Kandidaten** (billig, darf großzügig sein – entschieden wird erst in 2): Bücher mit ähnlicher Titelseite (der
   Titel-pHash steht nach Stufe 2 schon im Cache; Multi-Index aus `phash::cluster`) **oder** mit gleichem *lockeren*
   Namensschlüssel (E2: Serie + Bandnummer ohne Verlag, Jahr, `c2c`, Scanner-Gruppe). Byte-gleiche Bücher zählen einmal
   (Einheiten/`exact` wie 010 E5). Nur Kandidaten werden ganz gelesen; Fortschritt, Pause und Abbruch über die
   Job-Engine, eigene Phase im `DupEvent`.
2. **Seitenabgleich** (rein, ohne I/O, mit Katalog): Seitenfolgen zweier Bücher in Lesereihenfolge
   (`cover::choose::pages`, PDF über `pdf::`), flache Seiten (Kontrast < 3) zählen nicht, Abgleich als längste
   gemeinsame Teilfolge mit „gleich = pHash-Abstand ≤ T“. Ergebnis je Paar: Deckung der kürzeren **und** der längeren
   Folge und die **Lücken** – je Lücke, welche Seiten nur das eine, nur das andere oder beide Exemplare dort haben und
   wo sie liegt (Anfang, Mitte, Ende).
3. **Urteil** aus dem Abgleich (Schwellen in E1, nach der Messung):
   - *derselbe Band* – hohe Deckung in **beide** Richtungen;
   - *enthalten* – hohe Deckung nur der kürzeren Folge (Einzelband im Sammelband): wird gezeigt, **nie** zum Löschen
     vorgeschlagen;
   - *teilweise* – mittlere Deckung: gezeigt, nie vormarkiert;
   - sonst keine Gruppe.
   Eine Lücke, in der **beide** Seiten haben, ist „anders geschnitten“ (Doppelseite geteilt, ersetzte Seite), keine
   fehlende Seite. Eine Lücke, in der nur ein Exemplar Seiten hat, ist dort „mehr“ bzw. beim anderen „fehlt“; am
   Anfang/Ende sind das meist Zugaben (Scanner-Seite, Werbung), in der Mitte fehlende Inhaltsseiten.
4. **Zusammenführen** mit den Stufen aus 010 (E5 dort): neue Beziehung zwischen *identisch* und *Name* (Name der
   Beziehung im Design; hier „Scan“). Stufe 2 von heute bleibt. Vetos bleiben: ComicInfo mit anderer Serie/Nummer
   (010 E7); zu `name_key::other_volume` s. E3.
5. **Grenzen und Cache:** Die Grenzen von `book::` (20 s, 512 MiB übersprungen) sind für vier Seiten gedacht – für den
   ganzen Durchlauf eigene, begründete Grenzen (E4); was sie reißt, ist „nicht vergleichbar“, nie ein Treffer.
   Seitenfolgen kommen in den Fingerabdruck-Cache (Schlüssel wie 010 E3; Größe/Format in E4). Der Cache entscheidet
   weiterhin nie über das Entfernen.
6. **Umfang der Suche:** wie bisher die Kategorie; dazu „nur der Ordner bzw. die Serie, die gerade offen ist“ (E8) –
   Marc räumt serienweise auf.
7. Läuft in **beiden Hüllen** (Desktop und Server) wie die Suche aus 010; im Server mit Rücksicht auf ein NAS
   (Anzahl Worker, niedrige Priorität wie beim Thumbnail-Job).

### B – Welches Exemplar bleibt

Die Engine bleibt rein im Frontend (`features/duplicates/dup-rules.ts` + Katalog `dup-rules.cases.json`); die Daten
dafür liefert Rust je Exemplar (`DupMember` erweitern, beide Seiten + Test).

1. Neue Regelarten (Namen im Design):
   - **vollständiger** – keine fehlenden Inhaltsseiten laut Abgleich (Lücken in der Mitte, die nur das andere
     Exemplar füllt). Ersetzt für Exemplare mit Abgleich die Regel `pages`: die rohe Seitenzahl sagt nichts (54 gegen
     53 Seiten nur wegen anders geteilter Vorsatzblätter).
   - **ohne Zugaben** – keine Seiten am Anfang/Ende, die das andere Exemplar nicht hat (Scanner-Seite); abschaltbar.
   - **Namensschema** – der Name passt zu einem einstellbaren Stil (z. B. Unterstriche statt Leerzeichen – so heißt
     der Rest von Marcs Sammlung).
   - **Schlussentscheid für byte-gleiche Exemplare** – trennt bis dahin nichts, bleibt das erste in natürlicher
     Reihenfolge von `relPath`; nur zwischen Exemplaren derselben `exact`-Gruppe, immer zuletzt. Gleiche Bytes sind
     gleich gut – „unentschieden“ ist hier nur Arbeit.
2. `resolution` misst, wo ein Abgleich da ist, den **Median über die Seiten** statt der Titelseite und trennt erst
   über einer Toleranz (Vorschlag 15 % der Pixelzahl; 1920 gegen 2048 px trennt nicht). Ohne Abgleich wie bisher.
3. Reihenfolge und Defaults im Design als Frage an Marc (E5) – ausdrücklich mit dem gemessenen Fall „gleicher
   Ur-Scan, einmal überarbeitet und größer gespeichert“: Was soll dort gewinnen?
4. Vormarkieren: heute markieren die Regeln nur byte-gleiche Kopien (`duplicates.markSimilar`, Default aus – 010 §9
   hat den Grund). Ob „derselbe Band“ aus dem Seitenabgleich vormarkiert wird, entscheidet E6 **nach der Messung**.
5. Die Ergebnis-Ansicht (010 E8) zeigt je Exemplar, was die Regeln wissen: Seiten, Median-Auflösung, MB je Seite,
   Deckung zum behaltenen Exemplar und die Unterschiede als Text („2 Seiten nur hier, am Ende“, „es fehlen 3 Seiten
   in der Mitte“, „enthalten in …“). Ob die abweichenden Seiten auch als Bilder nebeneinander zu sehen sind: E9.

### C – Aufräumen

1. **Papierkorb** wie 010 E9. Der Job prüft die neue Beziehung unmittelbar vor dem Entfernen **frisch** (beide Bücher
   ganz gelesen, ohne Cache, Schwellen der Suche) – wie heute `similar`. „Enthalten“ und „teilweise“ kann der Job
   nicht bestätigen: solche Kopien nimmt er nicht an.
2. **In einen Dubletten-Ordner verschieben** (Folge-Idee aus 010 E9; Desktop, im Server nur nach Punkt 3): Ziel aus
   den Einstellungen, Unterstruktur wie `relPath`; nur **Umbenennen auf demselben Laufwerk** (nie kopieren + löschen; anderes Laufwerk →
   eigener Fehlercode, die Datei bleibt), nie überschreiben, dieselben Prüfungen je Kopie wie beim Papierkorb. Der
   Ordner darf in keiner Kategorie liegen oder wird vom Scan ausgenommen (E7) – sonst findet die nächste Suche die
   verschobenen Bücher wieder.
3. **Verschieben im Server** (Unraid/Docker) – **ab Werk aus**, und der Server **löscht weiterhin nie**. Marcs Lage:
   Die Sammlung liegt auf dem NAS, die Suche läuft dort; die Desktop-App über das Netzlaufwerk müsste Hunderte GB
   noch einmal lesen, hat einen eigenen Cache, und der Papierkorb auf Freigaben ist nicht abgenommen. Schranken, alle
   zugleich:
   - **Schalter am Container** (Name in E13, z. B. `CC_DUPLICATES_MOVE_DIR=<ordner>`): nur wenn er gesetzt ist, bietet
     der Server den Command überhaupt an (sonst gibt es ihn nicht – wie heute `start_dedupe`). Kein Schalter in der
     Oberfläche, nichts davon in `settings.json`: wer nur den Browser hat, kann es nicht einschalten.
   - **Nur mit `CC_PASSWORD`**: Schalter ohne Passwort → der Server startet nicht und sagt warum (wie bei
     Überschneidung von Config-/Cache-Ordner und Bibliothek, 010 Review #3).
   - **Ziel nur aus der Container-Konfiguration**, nie aus einer Anfrage: ein echter Ordner (kein Link), beim Start
     geprüft – schreibbar, innerhalb von `CC_LIBRARY_ROOTS` **oder** ausdrücklich daneben eingehängt, in keiner
     Kategorie bzw. vom Scan ausgenommen (E7), keine Überschneidung mit `/config` und dem Cache.
   - **Nur Umbenennen** wie in Punkt 2: nie kopieren + löschen, nie überschreiben. Ist die Sammlung nur lesbar
     eingehängt (`:ro`, die Empfehlung aus `docs/server.md`) oder liegt das Ziel auf einem anderen Dateisystem,
     scheitert jede Kopie mit einem klaren Fehlercode und bleibt, wo sie ist.
   - **Nur sichere Beziehungen**: „identisch“ und „derselbe Band“ – nie „Name“, nie „ähnlich“ aus den ersten vier
     Seiten, nie „enthalten“/„teilweise“. Der Server lehnt andere ab, gleich was der Client schickt.
   - **Derselbe Job, dieselben Prüfungen je Kopie** wie Desktop (Bücher nur per Id über `BookRegistry::path` mit
     `LinkGuard`, behaltenes Exemplar vor und nach jedem Schritt, Beziehung frisch geprüft, Schwelle der Suche vom
     Server gemerkt – 010 Review, Hinweise). Ein Verschiebe-Job zur Zeit; Fortschritt, Abbruch und Wiederanhängen wie
     die anderen Jobs des Servers.
   - **Sichtbar**: Die Oberfläche im Browser zeigt den Weg nur, wenn der Server ihn meldet (Fähigkeit in der Antwort
     von `about`/Start, nicht geraten), mit eigenen Wörtern („In den Dubletten-Ordner“, nicht „Löschen“) und dem
     Zielordner im Bestätigungsdialog. Im Server-Log je Lauf eine Zeile mit Anzahl und Bytes, **ohne Pfade**.
   - `docs/server.md`, `docs/server-de.md`, `docs/unraid.md` und die Unraid-Vorlage (`krocon/unraid-templates`,
     Variable als „Advanced“, leer): was der Schalter tut, dass die Sammlung dafür schreibbar eingehängt sein muss,
     dass der Ordner von Hand geleert wird.
4. **Skript exportieren** (beide Hüllen; im Browser als Download): aus den gezeigten Entscheidungen eine Textdatei,
   die der Nutzer selbst prüft und ausführt. **Die App führt nie ein Skript aus** und schreibt es nur dorthin, wohin
   der Nutzer es speichert.
   - Erzeugt in Rust als reine Funktion (Pfade bleiben opak, CLAUDE.md §4), Bücher nur per Id über die Registry.
   - POSIX-`sh` (Unraid, macOS, Linux); PowerShell in E10. Jeder Pfad in einfachen Anführungszeichen mit `'\''`;
     Namen mit Zeilenumbruch oder Steuerzeichen kommen **nicht** ins Skript, sondern als übersprungen in den Kopf.
   - Je Kopie ein Schritt, der zuerst prüft: behaltenes Exemplar da und so groß wie gezeigt, Kopie da und so groß wie
     gezeigt, für byte-gleiche zusätzlich `cmp -s`; erst dann verschieben (`mkdir -p`, `mv -n`) in einen Ordner, den
     der Dialog abfragt. Löschen (`rm`) nur als ausdrücklich gewählte Art, nie Default. Portabel prüfen (z. B.
     `find "$f" -prune -size <n>c` statt `stat`, das sich zwischen GNU, BSD und BusyBox unterscheidet).
   - **Pfad-Präfix ersetzen**: im Container heißt die Sammlung anders als auf dem Host (`/comics/…` gegen
     `/mnt/user/…`) – der Dialog bietet „ersetze Anfang A durch B“ mit Vorschau der ersten Zeilen.
   - Kopf mit Datum, Kategorie, Anzahl, Bytes und dem Hinweis, dass der Stand der Suche gilt; am Ende eine Zählung
     „verschoben / übersprungen“.
   - **Drei Wege, das Skript zu bekommen** – der erste geht immer, keiner hängt an der Größe des Skripts:
     1. **Datei**: Desktop über den Speichern-Dialog, Browser als Download. Das ist der Hauptweg und der Default-Knopf.
     2. **Auf dem Server ablegen** (nur Server-Hülle): das Skript liegt dann schon dort, wo es läuft, statt als
        Download auf einem anderen Rechner. Ziel ist fest `<CC_CONFIG_DIR>/exports/` (`/config/exports/`, auf Unraid
        unter `appdata`) – nie ein Pfad aus der Anfrage, nie in der Sammlung. Den Dateinamen bildet der Server
        (Datum, Uhrzeit, laufende Nummer; kein Kategorie-Titel, nichts vom Client), geschrieben wird atomar
        (`fs_atomic`), nie über eine vorhandene Datei, **nicht ausführbar** (der Nutzer startet es mit `sh <datei>`).
        `exports` muss ein echter Ordner sein (kein Link, wie `covers`/`pages` in 010 Review #3). Grenzen, damit ein
        Client die Platte nicht füllt: Größe je Skript und Anzahl/Gesamtgröße der Ablage (älteste weichen oder der
        Export wird abgelehnt – E15). Der Dialog zeigt danach den Pfad **im Container** und den Hinweis, wo `/config`
        auf dem Host liegt; „Pfad-Präfix ersetzen“ gilt für den Inhalt des Skripts, nicht für diesen Ablageort.
     3. **Kopieren** in die Zwischenablage – nur ein Zusatz für kleine Skripte: der Knopf erscheint nur, wenn der
        Browser es kann (`isSecureContext` und `navigator.clipboard`; über `http://<ip>:8080` wie auf Marcs Unraid
        geht es **nicht**) und das Skript unter einer Grenze bleibt (E15). Sonst gibt es den Knopf nicht – kein
        ausgegrauter Knopf ohne Erklärung, kein stilles Scheitern; schlägt das Kopieren fehl, sagt es die Live-Region
        und die Datei bleibt der Weg. Bei dieser Gelegenheit prüfen: „Pfad kopieren“ im Buchmenü ruft
        `navigator.clipboard.writeText` ohne diese Prüfung (`grid.store.ts`, `copyPath`) – im Browser ohne HTTPS
        endet das vermutlich nur in der Fehlermeldung; Befund ins Design, Behebung dort entscheiden.
5. **Vorschaubilder gehen mit** (alle Wege): nur die Plätze aus `cover::sidecar::candidates` für die Endungen
   der Kategorie, nur reguläre Dateien bis `sidecar::MAX_BYTES`, und ein Bild mit dem **Stamm** des Buchs
   (`Band.jpg`) nur, wenn kein anderes Buch mit diesem Stamm im Ordner bleibt (010 Review #5: `Band.cbz` und
   `Band.pdf` teilen es). Schlägt ein Vorschaubild fehl, ist das eine Notiz im Bericht, kein Fehler der Kopie.
6. `CLAUDE.md` §4 „Löschen (010)“ nachziehen: was der Desktop jetzt darf; der Server löscht nie und ändert die
   Sammlung nur durch das Verschieben aus Punkt 3, wenn der Betreiber es eingeschaltet hat; was das Skript ist.

### D – Zwischenergebnis, Cache und Zeitanzeige (unabhängig von A–C)

1. **Abbrechen liefert, was sicher ist:** `Done { cancelled: true }` trägt die Gruppen, die bis dahin feststehen –
   identische, deren Mitglieder alle bis zum Ende verglichen sind (voller Hash oder der Teil-Hash deckt die ganze
   Datei); ähnliche und „derselbe Band“ unter den Büchern, die schon gelesen sind (das Gruppieren selbst ist schnell);
   Namensgleiche nur, soweit ihre Prüfung (010 Review #2) gelaufen ist. Nie eine Gruppe aus einer halben Prüfung.
2. **Stetig statt am Ende:** Heute läuft Stufe 1 in zwei Durchgängen über alle Größen-Gruppen (erst Kopf/Ende, dann
   ganze Dateien) – bricht man im ersten ab, steht noch nichts fest. Die Arbeit so ordnen, dass Ergebnisse mit der
   Zeit wachsen (E12), ohne das Endergebnis zu ändern (gleiche Gruppen, gleiche Reihenfolge wie ein Lauf ohne Abbruch
   über dieselben Bücher – Test).
3. **Ehrlich kennzeichnen:** `DupStats` sagt, wie viele Bücher je Stufe **nicht** angesehen wurden; die Ansicht zeigt
   das als Text (der Hinweis `cancelledNote` bekommt Zahlen) und in der Live-Region. Gruppen aus einem Teilergebnis
   werden von den Regeln wie sonst entschieden; am Bestätigungsdialog steht der Zusatz, dass ein besseres Exemplar
   unter den nicht gelesenen Büchern sein kann.
4. **Entfernen aus einem Teilergebnis ist erlaubt** und bleibt sicher: Der Job prüft jede Kopie frisch gegen das
   behaltene Exemplar (010 E9). Unvollständig heißt nur „es können Gruppen oder Exemplare fehlen“ – nie geht das
   letzte Exemplar. Das im Review ausdrücklich prüfen lassen.
5. **Cache während des Laufs speichern:** alle paar Minuten Arbeitszeit (Vorschlag 3 min; Pausen zählen nicht) und
   beim Pausieren, atomar wie bisher (`fs_atomic`), mit denselben Grenzen und derselben Auslese wie `DupCache::save`.
   Die Worker dürfen dafür nicht stehen (Stand unter der Sperre kopieren, außerhalb schreiben). Schlägt das Schreiben
   fehl, läuft die Suche weiter. Ein Lauf, der danach hart endet (Absturz, Container neu gestartet), verliert
   höchstens dieses Intervall.
6. **Dauer und Restzeit** im Such-Dialog und kurz in der Toolbar neben „Duplikate 53 %“ – etwa
   „Phase 2 von 4 · Dauer 1:12 h · diese Phase noch etwa 40 min“. Bestand: `DupEvent::Progress` trägt schon
   `elapsedMs` (Arbeitszeit, Pausen zählen nicht), der Dublettendialog zeigt es nur nicht; der Dialog „Generate
   thumbnails“ hat „Dauer“ und „Übrig“ (`features/jobs/job-time.ts`, `remainingMs`) – Rechnung, Formate und Texte
   von dort, nichts Zweites.
   - **Dauer** des ganzen Laufs, dazu welche Phase von wie vielen läuft (die Zahl hängt von den gewählten Stufen ab;
     der Seitenabgleich aus A ist eine eigene Phase).
   - **Restzeit nur für die laufende Phase** – die Phasen sind verschieden schnell (Kopf/Ende lesen gegen Bücher
     öffnen gegen ganze Bücher lesen), und wie viel die nächste zu tun hat, steht erst fest, wenn sie beginnt. Keine
     Restzeit für den ganzen Lauf vortäuschen.
   - **Tempo der letzten Minuten**, nicht der Durchschnitt seit Beginn: Bücher aus dem Cache gehen in Millisekunden
     durch, neue brauchen Sekunden (E14). Die Gesamtzahl der ersten Phase ist erst eine Obergrenze und wird nach
     dem ersten Durchgang korrigiert (`exact`: `total`) – die Anzeige darf dabei nicht springen oder rückwärts laufen;
     besser eine Zahl, die stimmt (D.2 ordnet die Arbeit ohnehin neu).
   - **Lieber nichts als geraten:** zu wenig gemessen, pausiert oder Tempo null → keine Restzeit (pausiert: „Pause“);
     gerundet anzeigen („etwa 40 min“, nicht „39:47“), in der Live-Region höchstens bei Phasenwechsel und in großen
     Abständen ansagen, nicht bei jedem Ereignis.
   - **Wer später dazukommt, sieht dasselbe:** Ein Browser-Tab, der sich nach dem Neuladen wieder anhängt
     (`attach_job`), kennt den Beginn der Phase nicht – das Ereignis trägt, was die Anzeige braucht (DTO auf beiden
     Seiten + Test), statt dass das Frontend es aus der Folge der Ereignisse errät.
   - Am Ende und nach dem Abbrechen nennt die Zusammenfassung die Dauer des Laufs.
7. Beide Hüllen. Im Browser bleibt das Teilergebnis – wie jedes Ergebnis – ohne Lösch-Weg, mit dem Export aus C und,
   wo eingeschaltet, dem Verschieben aus C.3.

## Entscheidungsfragen

- **E1** Schwellen des Seitenabgleichs: T (die Messung spricht für 10–12; `MAX_THRESHOLD` ist heute 16 und gilt je
  Seite der ersten vier), Deckung für „derselbe Band“ / „teilweise“ / „enthalten“, Mindestzahl verglichener Seiten
  (ein Heft mit 6 Seiten?). Mit Tabelle aus der größeren Demo-Basis begründen.
- **E2** Lockerer Namensschlüssel für Kandidaten: alle Klammergruppen aus `name_key` streichen (einfach, in Rust)
  oder die Serien-Heuristik aus 011 (`features/grid/book-info.ts`, lebt im Frontend) nach Rust holen? Dazu ComicInfo
  `Series` + `Number`, wo vorhanden.
- **E3** `name_key::other_volume` (010 Review #1) verbietet „ähnlich“ für Namen, die sich nur in einer Zahl
  unterscheiden – das trifft auch `Band 01 (2000)` gegen `Band 01 (2002)` desselben Buchs. Darf ein Abgleich **aller**
  Seiten dieses Veto überstimmen, und ab welcher Deckung? (Der Grund des Vetos waren vier gleiche Anfangsseiten.)
- **E4** Grenzen und Kosten des ganzen Durchlaufs: Zeit- und Bytegrenze je Buch, Zahl der Kandidaten je Lauf,
  Cache-Format und -Größe (heute `duplicates.json` ≤ 64 MiB; 60 Seiten × 8 Byte je Buch), schnelleres Dekodieren
  (verkleinert dekodieren statt in voller Auflösung) – gemessen, nicht geschätzt, auch einmal über das NAS.
- **E5** Reihenfolge und Defaults der Regeln (B.1–B.3), Fragen an Marc gesammelt.
- **E6** Vormarkieren für „derselbe Band“: nie / per Schalter wie `markSimilar` / ab sehr hoher Deckung in beide
  Richtungen ohne Lücke in der Mitte. Was ist mit „dieselben Zeichnungen, anderer Inhalt“ (andere Sprache, s/w) –
  reicht ein feinerer Vergleich der getroffenen Seiten (größeres Raster, Farbe) als zweites Maß, oder bleiben solche
  Gruppen immer Vorschlag?
- **E7** Dubletten-Ordner: ein Ordner je Kategorie oder einer für alle, wo er liegen darf, wie der Scan ihn auslässt,
  was bei Namensgleichheit im Ziel geschieht.
- **E8** Suche nur im offenen Ordner/der offenen Serie: über `relPath`-Präfix oder die Gruppen der Ansicht (011)?
- **E9** Unterschiede ansehen: reicht Text + „im Leser öffnen“ (gibt es, `Mod+Enter`), oder eine Ansicht der
  abweichenden Seiten nebeneinander (Seiten über das Schema `ccpage`)? Umfang ehrlich schätzen – notfalls eigener
  Folge-Prompt.
- **E10** Skript: nur `sh` oder auch PowerShell; Zeilenenden; Kodierung der Datei; was mit Pfaden geschieht, die
  nicht UTF-8 sind (Linux).
- **E11** Teilen: Ist C groß genug für einen eigenen Branch nach A + B? D hängt an nichts davon und hilft Marc
  sofort – als erster, eigener Schritt (eigener Commit oder Branch) vor A? Im Design entscheiden und dort festhalten.
- **E12** Zwischenergebnis: Wie wird Stufe 1 geordnet, damit Gruppen stetig feststehen (Größen-Gruppe für
  Größen-Gruppe ganz zu Ende, kleine Gruppen oder große Dateien zuerst?) – und was kostet das auf drehenden Platten
  (heute liest der erste Durchgang nur je 128 KiB)? Reicht „Abbrechen zeigt das Teilergebnis, der nächste Lauf macht
  dank Cache weiter“, oder braucht es zusätzlich „Zwischenstand ansehen“ bei pausiertem Job, der danach weiterläuft?
  Vorschlag: nur beim Abbrechen – ein Weg weniger, und der Cache macht das Fortsetzen billig.
- **E13** Verschieben im Server: Name und Form des Schalters (eine Variable = Zielordner, oder Schalter + Ziel
  getrennt); muss das Ziel in `CC_LIBRARY_ROOTS` liegen? **Unraid prüfen, nicht annehmen:** Bleibt ein Umbenennen
  innerhalb einer Benutzerfreigabe (`/mnt/user/…`, shfs) ohne Kopieren, wenn die Freigabe über mehrere Platten
  verteilt ist und der Zielordner auf der Platte der Datei noch nicht existiert? Was meldet der Container bei `:ro`
  (`EROFS`) und über Dateisystemgrenzen (`EXDEV`)? Rechte der verschobenen Dateien (`nobody:users`, PUID/PGID des
  Containers). Reicht das eine Passwort für alle (016: keine Benutzerkonten) als Schranke – oder zusätzlich eine
  Bestätigung, die nur der Betreiber kennt?
- **E14** Zeitanzeige: Wo wird das Tempo gerechnet – in Rust (reine Funktion mit künstlicher Uhr, jeder Zuhörer
  bekommt dieselbe Zahl) oder im Frontend aus Phase, Zähler und Zeit der Phase? Welches Fenster („letzte Minuten“:
  feste Zeit, feste Zahl Bücher, geglättet)? Was zeigt die Toolbar bei wenig Platz?
- **E15** Skript-Ablage und Kopieren: Grenzen (Größe je Skript, Anzahl und Gesamtgröße in `exports/`), was beim
  Überschreiten geschieht, ob die Oberfläche abgelegte Skripte auflisten und entfernen kann oder der Betreiber das
  im Dateisystem tut; Grenze für „Kopieren“; ob die Ablage ohne `CC_PASSWORD` erlaubt ist (der Server schreibt dort
  heute schon Einstellungen ohne Passwort – das Skript enthält Pfade der Sammlung, die die Oberfläche ohnehin zeigt).

## Tests

- **Rust, rein:** Seitenabgleich mit Katalog (`testdata/*.cases.json`): gleiche Folge; Seite mehr am Anfang, in der
  Mitte, am Ende; anders geteilte Doppelseite; Einzelband im Sammelband; nur flache Seiten; leere Folge; Bände einer
  Serie mit gleichem Vorspann (kein Treffer); Schwellen an der Grenze. Lockerer Namensschlüssel mit Katalog (die
  Muster aus dem Befund, `Asterix 1` ≠ `Asterix 2`, nur Zahlen = kein Schlüssel).
- **Rust, Suche:** erzeugte Bücher (Generator wie in `duplicates/tests.rs`): derselbe Band neu skaliert und neu
  komprimiert, mit Scanner-Seite, mit fehlender Seite, als CBZ/CBR/PDF, im Sammelband; Kandidat ohne Bestätigung ist
  keine Gruppe; Grenzen gerissen → „nicht vergleichbar“; Abbruch mitten im Durchlauf; Cache trifft/veraltet.
- **Rust, Aufräumen:** jede Prüfung des Jobs einzeln rot machen (Mutationsprobe wie 010 §9) – auch für die neue
  Beziehung und das Verschieben (anderes Laufwerk, Ziel belegt, Ziel in einer Kategorie); Vorschaubilder (geteilter
  Stamm bleibt, Symlink/zu groß bleibt). **Skript:** Katalog feindlicher Namen (`'`, `"`, `$(…)`, Backticks, `;`,
  führendes `-`, Leerzeichen, Umlaute NFC/NFD, Emoji, Zeilenumbruch → übersprungen) und – unter Unix – das erzeugte
  Skript in einem Temp-Ordner mit `sh` **wirklich ausführen**: richtige Dateien verschoben, geänderte Kopie
  übersprungen, fehlendes behaltenes Exemplar → nichts verschoben, zweiter Lauf tut nichts.
- **Rust, Zwischenergebnis:** Abbruch in jeder Phase (vor, in und nach Stufe 1, beim Öffnen der Bücher, beim
  Seitenabgleich) → nur fertig geprüfte Gruppen, jede auch im vollständigen Lauf enthalten, Zähler „nicht angesehen“
  stimmen; ein zweiter Lauf danach liest nichts doppelt (`from_cache`) und liefert dasselbe wie ein Lauf am Stück.
  **Cache:** Zwischenspeichern mit künstlicher Uhr; ein Lauf, der ohne Abschluss endet (Job-Thread verworfen, kein
  letztes `save`), hinterlässt den Stand des letzten Intervalls; Schreibfehler bricht die Suche nicht ab; die Datei
  ist nie halb (atomar), auch wenn zwei Speicherungen dicht aufeinander folgen.
- **Skript ablegen/kopieren:** Server legt nach `exports/` – Name vom Server, ein Name oder Pfad in der Anfrage
  wirkt nicht; vorhandene Datei bleibt; `exports` als Link → abgelehnt; Grenzen greifen; Datei nicht ausführbar,
  Inhalt = der Download Byte für Byte; nichts davon in der Desktop-Hülle. Frontend: „Kopieren“ fehlt ohne sicheren
  Kontext und über der Grenze, Fehlschlag wird angesagt, Download bleibt der Default-Knopf.
- **Server** (`server/`, Tests im Prozess wie die bestehenden): ohne Schalter gibt es den Command nicht (404 wie
  jeder Desktop-Command) und die Fähigkeit wird nicht gemeldet; Schalter ohne `CC_PASSWORD`, Ziel fehlt/ist ein
  Link/liegt in einer Kategorie/überschneidet `/config` → Start abgelehnt; Anfrage ohne bzw. mit falschem Passwort;
  Beziehung `name`/`similar`/„enthalten“ → abgelehnt; ein Ziel in der Anfrage wird ignoriert bzw. abgelehnt; nur
  lesbare Sammlung und anderes Dateisystem → jede Kopie bleibt, klarer Code; behaltenes Exemplar inzwischen geändert
  → Gruppe übersprungen; zweiter Job zugleich → `job_running`; kein Pfad im Log.
- **Zeitanzeige:** Rechnung rein und mit künstlicher Uhr – gleichmäßiges Tempo; 10 000 Bücher aus dem Cache, dann
  langsame (die Restzeit folgt dem neuen Tempo, statt Minuten zu versprechen); Pause (Zeit steht, keine Restzeit);
  Phasenwechsel (beginnt neu, nichts von der alten Phase); Gesamtzahl wird korrigiert (kein Sprung rückwärts); zu
  wenig gemessen → nichts. Dialog und Toolbar: Dauer, Phase n von m, Restzeit oder keine; ein später Zuhörer zeigt
  dieselben Werte wie der erste; Formate über `core/i18n/format.ts`, Texte in beiden Sprachen.
- **Frontend:** Regel-Katalog (neue Regeln, Toleranz, Schlussentscheid nur in der `exact`-Gruppe, „enthalten“ nie
  markiert), Store (neue Phase, Export-Dialog, Präfix-Vorschau), Texte in beiden Sprachen, Ansicht im Browser ohne
  Lösch-Weg und mit Export; der Verschiebe-Weg erscheint dort nur, wenn der Server die Fähigkeit meldet.
- **Messung:** ein `#[ignore]`-Test oder das Werkzeug gegen die Demo-Sammlung; Tabelle (Treffer, Fehltreffer, Zeiten)
  ins Design-Dokument.
- **Ende-zu-Ende** nur auf einer **Kopie** (unter APFS `cp -c`): der Ordner `Die rote Kaiserin` samt Vorschaubildern,
  dazu die Test-Sammlung aus 000.

## Akzeptanzkriterien

- [ ] Auf der Kopie von `Die rote Kaiserin`: **vier Gruppen mit je vier Büchern** (je zwei byte-gleiche Paare, die
      Paare untereinander „derselbe Band“), je Exemplar die Unterschiede in Worten (Scanner-Seite am Ende, anders
      geteilte Vorsatzblätter – keine „fehlenden Seiten“); kein Buch der übrigen Demo-Sammlung in einer Gruppe.
- [ ] Jede dieser Gruppen ist mit den Default-Regeln **entschieden**, der Grund steht am Exemplar; die byte-gleichen
      Paare bleiben nie unentschieden.
- [ ] Die Suche über die ganze Demo-Sammlung liest nur Kandidaten ganz; Zeiten mit und ohne Cache sind dokumentiert,
      dazu eine Hochrechnung für 79 300 Bücher und eine Messung über das NAS (oder der Grund, warum sie fehlt).
- [ ] Sammelband gegen Einzelband wird als „enthalten“ gezeigt und lässt sich nicht zum Entfernen markieren.
- [ ] Verschieben in den Dubletten-Ordner: Bücher **und** ihre Vorschaubilder liegen mit Unterstruktur dort, nichts
      wurde überschrieben, die nächste Suche findet sie nicht wieder; nie das letzte Exemplar.
- [ ] Das exportierte Skript verschiebt auf der Kopie genau die gezeigten Kopien, überspringt eine inzwischen
      geänderte Datei und läuft mit Namen voller Sonderzeichen ohne Schaden; im Browser (Server-Hülle) gibt es den
      Export mit ersetztem Pfad-Präfix – als Download und als Ablage in `/config/exports/`, die sich auf dem Host
      mit `sh` ausführen lässt; „Kopieren“ erscheint nur, wo es wirklich geht (über HTTP nicht).
- [ ] Server **ohne** Schalter: kein Weg, der die Sammlung ändert – wie heute, auch nicht mit einer von Hand gebauten
      Anfrage. Server **mit** Schalter und Passwort, Sammlung schreibbar eingehängt (Docker lokal; auf Unraid Marcs
      Abnahme): die gezeigten Kopien samt Vorschaubildern liegen danach im Dubletten-Ordner, nichts ist gelöscht,
      nichts überschrieben, das behaltene Exemplar unberührt. Mit `:ro` eingehängt: verständliche Meldung, nichts
      verändert.
- [ ] „Abbrechen“ mitten in einer langen Suche zeigt die bis dahin sicheren Gruppen mit dem Hinweis, wie viele
      Bücher noch nicht angesehen wurden; daraus lässt sich aufräumen. Der nächste Lauf setzt dank Cache fort und
      endet mit demselben Ergebnis wie ein Lauf am Stück.
- [ ] Die App bzw. der Server-Prozess wird mitten in der Suche hart beendet: der nächste Lauf liest höchstens die
      Bücher des letzten Intervalls neu (gezählt über `from_cache`, Wert dokumentiert).
- [ ] Während der Suche zeigen Dialog und Toolbar die Dauer, die Phase („2 von 4“) und für die laufende Phase eine
      Restzeit, die bei einem langen Lauf über die Demo-Sammlung am Ende der Phase auf höchstens ein Viertel genau
      war (gemessen, Wert dokumentiert); bei Pause und kurz nach dem Start steht keine Restzeit da; nach dem
      Neuladen des Browser-Tabs stehen dieselben Werte wieder da.
- [ ] Tastatur, Fokus, Live-Region, light und dark wie 000; Texte Englisch und Deutsch.
- [ ] Review durch einen separaten Agenten: Verschieben und Papierkorb (nie das behaltene Exemplar, nie über
      Laufwerksgrenzen kopieren), Vorschaubilder, Quotierung des Skripts, die neuen Lesegrenzen gegen feindliche
      Archive, Entfernen aus einem Teilergebnis (D.4) und – eigener Schwerpunkt – das Verschieben im Server
      (C.3): Kann eine Anfrage ohne Schalter, ohne Passwort, mit fremdem Ziel, mit erfundenen Ids oder mit einer
      schwächeren Beziehung etwas bewegen?

## Nicht im Umfang

- Endgültiges Löschen durch die App; Ersetzen durch Links; Suche über mehrere Kategorien (010 E4).
- Gedrehte oder gespiegelte Seiten als gleich erkennen.
- Reparieren oder Zusammenführen (fehlende Seiten aus dem anderen Exemplar ergänzen), Umpacken nach CBZ.
