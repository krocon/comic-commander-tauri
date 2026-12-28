# Design 021: Import-Ordner, Einsortieren, leere Ordner

Auftrag: [`021-import-einsortieren.md`](021-import-einsortieren.md). Marc hat die Bearbeitung ohne Rückfragen
beauftragt; das Gate 🛑 entfällt wie bei 010 und 018. Was er anders will, steht in §6.

## 1. Was die Sammlung zeigt

Gelesen: `_deu/files.json` (78 289 Bücher, 11 847 Serienordner) und die obersten Ebenen der übrigen Ordner.

- `_deu`: **jedes** Buch liegt in `<Buchstabe>/<zwei Buchstaben>/<Serie>/`. Umlaute zählen als Grundbuchstabe (`Käpt'n`
  → `k/ka`), alles außer a–z ist `_`. Ein führendes `Der`, `Die`, `Das`, `Ein`, `Eine`, `El`, `La` zählt nicht mit, `The`
  schon. Diese Wörter lassen sich aus den Ordnern lernen; damit passen alle 11 847 Ordner, ohne Ausnahme.
- `_eng`, `_fra`, `_spa`: `<Serie>/`, zum Teil tiefer; in `_eng` liegen dazu gut hundert Bücher lose.
- `_comics`: 515 Dateien flach nebeneinander – ein Haufen, keine Ordnung.
- Hefte mit Jahr im Namen liegen je Jahr zusammen (`Atze - 1989`, `Micky Maus 2018`).

Die Sammlung hat also **Zweige** (je Sprache) mit je eigener Regel.

## 2. Entscheidungen

- **E1 Schalter.** `CC_IMPORT_DIR=<ordner>` am Container, nur mit `CC_PASSWORD` (wie 018 E13). Ohne ihn gibt es weder
  Befehle noch Knöpfe. Nur im Server: der Auftrag nennt den Unraid-Modus; der Kern liegt trotzdem in `AppCore`.
- **E2 Merkdatei** `.cc-imports`, wie `.cc-duplicates`: der Scan lässt den Ordner auf jedem Gerät aus. Beim ersten Mal
  muss er leer sein **oder „import“ im Namen tragen** – ein Tippfehler (`/comics/_deu`) ließe sonst 78 000 Bücher aus der
  Ansicht verschwinden.
- **E3 Regeln lernen** (`filing::layout`, rein): Zweige, Form je Zweig (`a/ab/Serie`, `a/Serie`, `Serie`, flach),
  übersprungene Wörter, Schreibweise der Buchstabenordner. Nichts davon ist fest verdrahtet.
- **E4 Ziel eines Buchs**, in dieser Reihenfolge: (1) die Serie hat schon einen Ordner → dorthin (Jahresordner zuerst);
  (2) die Serie hat Jahresordner, nur dieses Jahr fehlt → neuer Ordner in derselben Schreibweise; (3) neuer Serienordner
  nach der Regel des Zweigs.
- **E5 Zweig.** (1) Unterordner in `_Imports` mit dem Namen eines Zweigs (`_Imports/_deu/…`) gilt immer; (2) nur ein Zweig
  kennt die Serie; (3) die Wörter im Dateinamen, verglichen mit denen der vorhandenen Bücher („Splitter“, „der“,
  „Scanlation“ …). Unter 95 % Sicherheit entscheidet der Nutzer im Dialog; bis dahin bleibt das Buch liegen.
- **E6 Einfluss des Nutzers.** Vorhandene Ordner gehen vor; für neue Ordner wählt er im Dialog „wie vorhanden“ oder eine
  feste Form (`filing.layout`). Ein eigener Regel-Editor wäre mehr, als die Struktur braucht.
- **E7 Immer erst ein Plan.** Der Lauf ändert nichts; er liefert die Liste „was wohin“. Der Client schickt danach nur Ids
  und Zweige zurück, nie einen Pfad: die Ziele stehen im Plan auf dem Server.
- **E8 Dubletten.** Nicht die ganze Sammlung gegen sich selbst, sondern nur Bücher, die zu einem neuen passen können
  (`duplicates::partners`: gleiche Größe, gleicher Name, ähnliche Titelseite), dann die vorhandene Suche. Es entscheiden
  die Regeln aus 010/018 – ohne „kürzester Pfad“ (sagt bei einem Buch in `_Imports` nichts), bei Gleichstand bleibt das
  alte. Selbst entschieden wird nur, was `identical` oder `scan` ist und im selben Zweig liegt; der Rest wartet.
- **E9 Verwerfen heißt löschen** – der Auftrag sagt es so. Es ist die **einzige** Stelle, an der der Server ein Buch
  löscht: nur Dateien aus `_Imports`, nur `identical`/`scan`, unmittelbar vorher gegen das bleibende Buch geprüft
  (`dedupe::run`). Wer das nicht will, stellt `filing.discard` auf „in den Dubletten-Ordner“.
- **E10 Ersetzen.** Das alte Buch wird **nie gelöscht**: es geht in den Dubletten-Ordner, das neue an seinen Platz.
  Schlägt der zweite Schritt fehl, kommt das alte zurück. Ohne `CC_DUPLICATES_MOVE_DIR` gibt es kein Ersetzen.
- **E11 Gruppieren** ist derselbe Plan mit anderer Quelle: lose Bücher der Sammlung (in der Kategorie selbst, in einem Zweig
  oder Buchstabenordner, in einem Haufen wie `_comics`). Bücher in einem Serienordner fasst es nie an.
- **E12 Leere Ordner** (`filing::empty`). Nach jedem Umzug – auch nach dem Aufräumen von Dubletten in den
  Dubletten-Ordner – verschwinden die Ordner darüber, die leer wurden. Schon vorhandene zeigt ein eigener Dialog und löscht
  sie auf Knopfdruck. Leer heißt: nichts oder nur `.DS_Store`, `Thumbs.db`, `desktop.ini`. Nie: die Kategorie selbst, der
  Import- und der Dubletten-Ordner, Ordner mit Merkdatei, fremde versteckte Ordner. Andere Ordner mit `_` am Anfang sind
  nicht geschützt: der Auftrag nimmt nur die beiden aus (`_deu2/comics` ist heute leer). Nach dem **Papierkorb** bleiben Ordner stehen: „Zurücklegen“ braucht sie.

## 3. Verträge

`start_filing_plan { categoryId, source: imports|loose|empty, layout }` → Strom `FilingEvent`: `progress`, `planned`,
`failed`. `start_filing { planId, file: [{ bookId, branch }], groups: DedupeGroup[], discard }` → `progress`, `done`,
`failed`. `kept_filing_plan { categoryId }`, `attach_job { kind: "filing" }`. `AppInfo.importDir`. Einstellungen
`filing.layout`, `filing.discard`. Neuer Fehlercode `invalid_import_dir`; ein verfallener Plan ist `plan_expired`.

## 4. Schritte

1. Rust rein: `filing::name`, `filing::layout`, `filing::empty`, `duplicates::partners`.
2. Rust-Ablauf: `jobs::filing`, `app::filing`, Scan-Merkdatei, Server.
3. Frontend: Fassade, Store, Zeilen-Logik, Dialog, Aktionen, Einstellungen.
4. Ende zu Ende gegen eine selbst gebaute Sammlung; Doku; Review.

## 6. Ergebnis und Abweichungen

**Geprüft.** An der Namensliste von `_deu` (78 289 Bücher): 91 % der vorhandenen Bücher kämen, neu eingelesen, in genau
ihren heutigen Ordner; der Rest ist meist eine Frage der Schreibweise (`01_AS_1` in `01 AS 1`). Neue Serien landen in 4 208
von 4 234 Fällen im richtigen Buchstabenordner. Ende zu Ende im Browser gegen eine selbst gebaute Sammlung mit den Ordnern
der echten und gegen eine ohne jede Ordnung; im Container mit `docker/smoke-test.sh`. **Nicht geprüft**: Unraid (shfs), SMB,
Dauer bei 107 000 Büchern. `/Volumes/Media/comics` wurde nur gelesen.

**Entscheidungen, die Marc anders wollen könnte**

- Ohne jede Ordnung schlägt die App `a/ab/Serie` vor und sagt es im Dialog; die Wahl steht in `filing.layout` (E6).
- Artikel zählen nicht mit, solange kein Ordner etwas anderes zeigt.
- `_comics` (515 lose Dateien) gilt als Haufen: „Lose Comics gruppieren“ schlägt für diese Bücher Plätze in den Zweigen vor.
  Haufen erkennt die App nur in der obersten Ebene.
- Zu volle Serienordner teilt sie nicht (nur Jahresordner, wo es sie schon gibt).
- Lesestand und Vorschaubilder neben dem Buch gehen mit; Bilder einer gelöschten Kopie bleiben liegen.
- Ein Plan umfasst eine begrenzte Zahl Bücher; der Dialog sagt, wie viele beim nächsten Mal drankommen. Wie viele Bücher der
  Sammlung noch kein bekanntes Cover haben, sagt er auch: dort fällt eine Dublette nur am Namen oder an der Größe auf.
- „Name vergeben“ heißt nur: Dort liegt eine Datei dieses Namens. Zwei neue Bücher mit demselben Ziel zeigt der Dialog, und
  eines bleibt liegen.

**Die eine Löschung** (E9) ist strenger als das Verschieben: `dedupe` verschiebt ab 80 % gleicher Seiten, gelöscht wird nur,
wenn das bleibende Buch jede Seite des neuen hat (bis auf höchstens zwei zusätzliche am Anfang oder Ende, meist vom Scanner) und selbst keine
kaputte.

**Review** durch einen Agenten ohne Kenntnis des Verlaufs; alle Funde behoben, je mit rotem Test:

1. Eine Kopie konnte gegen ein anderes Buch gelöscht werden als das, mit dem sie verglichen war.
2. Für das endgültige Löschen galt die Prüfung des Verschiebens (80 %).
3. Eine Serie, die wie der Dubletten- oder Import-Ordner heißt, wäre dorthin einsortiert worden.
4. Ein Plan überlebte den Wechsel des Kategorie-Ordners.
5. Auf einem Fehlerweg kam das alte Buch nicht zurück; jetzt immer, sonst Fehler `old_set_aside` mit dem Ort.
6. Ein Lesefehler galt als „Name ist frei“ (`platform::is_free`).
7. Dieselbe Datei unter zwei Pfaden; ein Ordner, der zwischendurch ein Link wurde.
8. Vorschaubilder gelöschter Kopien wurden ungeprüft mitgelöscht. Und: Ordner nicht eingehängter Laufwerke sehen leer aus –
   der Dialog weist darauf hin.

Erst Ende zu Ende gefunden: kleine Zweige neben einem mit Buchstabenordnern (`_eng`) galten nicht als Zweig; nach dem Wechsel
vom Suchen zum Plan verlor der Dialog den Fokus, und `Esc` schloss ihn nicht mehr; Artikel ohne Beispiel zählten mit.

**Offen**: Feld für `CC_IMPORT_DIR` in der Vorlage (`krocon/unraid-templates`); bis dahin eine Variable von Hand
(`docs/unraid.md`).
