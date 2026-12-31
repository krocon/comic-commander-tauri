# Design 023: Gleiche Serien zusammenlegen, leere Ordner automatisch löschen

Auftrag (Marc, 31.12.2026): „Betty & Dodge“ und „Betty und Dodge“ sind eine Serie und werden nicht so erkannt; auch ganz
`_deu` soll sich umgruppieren lassen; leere Ordner müssen nach einem Umgruppieren automatisch gelöscht werden. Freigabe:
„Lege los und setze dein Design um“. Grundlage: Namensliste von `_deu` (54 863 Bücher), Prototyp und Vorschau liegen nur
lokal in `umgruppieren/` (das Repo ist öffentlich).

## 1. Namen lesen (`filing::name`, `filing::layout`; gleich in `book-info.ts`)

- **E1 Ein Schlüssel für beide Seiten.** Serienansicht, `series:`-Filter und Einsortieren vergleichen Serien gleich: wie
  `name::key` (Umlaute als ae/oe/ue/ss, Akzente, Satzzeichen, `und`/`and`/`&`, führende Nullen), dazu ohne Leerzeichen
  (`OnkelDagobert`) – außer zwischen zwei Ziffern und bei weniger als 5 Zeichen (`M und M` ist nicht `MM`). Gemeinsamer Katalog
  `src-tauri/testdata/series-key.cases.json`. Ein Schlüssel ohne Buchstaben (`10`/`010`) legt nie zusammen.
- **E2 `%e4` ist `ä`**: `%XX` ab 0x80 als UTF-8, sonst Latin-1. Nur zum Vergleichen; die Datei behält ihren Namen.
- **E3 Weitere Nummern**: `-01-`, `01v08`; `198-Usagi Yojimbo 153 (Scanlation #198)` ist Band 153 von „Usagi Yojimbo“ (die Zahl
  vorn ist die Liste des Übersetzers, nur mit „Scanlation“ im Namen).
- **E4 Einzelband-Ordner**: Mit nur einem Buch zählt auch ein Doppelband (`171 172`), `279 10. Jahrgang`, `07 20000 Meilen`. Ein
  Ordner mit mehreren Teilen (`Trilogie - 02 - Verblendung Buch` mit Buch 1 und 2) ist einer, wenn daneben ein Band mit
  anderer Nummer und **gleichem Titel** liegt; `Earth 2 - Society` und `LTB 90 Jahre Donald Band` bleiben Serien.
- **E5** Ein Ordner mit einem Buch und einer Zahl im Namen sagt nichts darüber, wie die Serie heißt (Fehler in 1.6.1: 14
  Bände „Sidooh“ wären in `i/im/ims]Sidooh vol08 ch73` gelandet).

## 2. „Lose Comics gruppieren“ kann mehr

- **E6 Gleiche Serie, mehrere Ordner**: Alle Bücher gehen in **einen** der vorhandenen Ordner, je Bücherzweig. Welcher bleibt:
  zuerst der ohne Reste verlorener Zeichen, dann der mit mehr getrennten Wörtern, dann der vollste. Unterordner
  bleiben Unterordner. Bewegt wird Buch für Buch wie in 021 (umbenennen, nie ersetzen, Cover gehen mit); liegt dort schon eine
  Datei mit dem Namen, bleibt das Buch – und mit ihm sein Ordner. Der Client nennt nur die Id des Ordners.
- **E7 Ähnlich geschrieben** (ein Buchstabe anders, Umlaut verloren) ist nur ein **Vorschlag ohne Häkchen**: `Atlantis` und
  `Atlantic` sehen genauso aus wie `Bennie` und `Benni`.
- **E8 Bücher ohne Seriennamen** (`024 - Donald geht ein Licht auf`, auch jedes in einem Ordner für sich): auswählen und
  gemeinsam eine Serie geben. Der Name ist die einzige Eingabe, aus der ein Ordner wird; er geht durch `name::folder_name`
  (ein Name, kein Pfad) und durch die gelernte Ordnung – ein vorhandener Ordner der Serie gewinnt.
- **E9 Der Ordner zählt in der Serienansicht**, wenn die Serie aus dem Dateinamen fast so heißt wie er (E7). Sonst bliebe „Bennie“
  nach dem Zusammenlegen eine eigene Kachel.

## 3. Leere Ordner

- **E10** Nach „Lose Comics gruppieren“ und „Comics neu gruppieren“ gibt es keine leeren Ordner mehr: Der Plan sucht sie mit
  `filing::empty` und nennt sie, der Lauf löscht zuerst sie, dann bewegt er Bücher; was dabei leer wird, geht wie bisher sofort.
  Es gelten die Regeln aus 021: nur `remove_dir`, Import-, Dubletten- und Kategorie-Ordner bleiben. Kein Häkchen – so war
  es gewünscht; der Hinweis auf nicht eingehängte Laufwerke steht über der Liste.

## 4. Rückgängig

- **E11** Auch „Lose Comics gruppieren“ schreibt vor jedem Schritt ins Protokoll (`filing::journal`, neu: `kind`). Es bleibt ein
  Protokoll je Kategorie: Zurücknehmen lässt sich der **letzte** Lauf, gleich welcher Art, in seinem Dialog. Zurück gehen die
  Bücher samt Cover; gelöschte leere Ordner kommen nicht wieder, soweit kein Buch in sie zurückkehrt.
- **E12** Was am Pfad hängt, geht wie bei 022 E6 mit (`app::regroup::Follow`, jetzt auch für einzelne Bücher).

## 5. Phasen

1. Namensregeln und Einzelbände (Rust), Messung an der echten Liste gegen den Prototyp.
2. Zusammenlegen, Vorschläge, Serie geben, leere Ordner, Rückgängig im Job; Server-API.
3. Serienansicht mit gemeinsamem Katalog.
4. Dialog, Texte in 41 Sprachen.
5. `pnpm check`, Lauf am echten Server mit einer Kopie der Ordnerstruktur, Dokumente.

## 6. Ergebnis

Gemessen: `docs/architecture.md`, „Messungen“. An der nachgebauten Struktur von `_deu` gehen 4 039 Bücher in ihren Ordner,
ein zweiter Lauf findet nichts mehr, und Rückgängig legt jede Datei zurück. Im Plan geändert gegenüber dem Entwurf:

- Ein einzelner kleiner Buchstabe ist der Rest eines Worts (`Al s Baby`, `Ardale n`, `Daredevil v 4`): Der andere Ordner bleibt.
- Die leeren Ordner stehen eingeklappt **über** den Listen, nicht darunter: Bei 100 Zeilen je Liste sähe sie sonst niemand.
- Vorgeschlagene Ordner, die der Nutzer wählt, nehmen auch die losen Bücher mit, die der Plan in sie einsortiert.

### Nach dem Review (ein Agent, der den Code nicht geschrieben hat, 31.12.2026)

Kein Befund verlor oder überschrieb eine Datei. Geändert, jeweils mit einem Test, der vorher rot war:

- **E1, E7:** `&`, `und` und `and` sind dasselbe Wort, aber es zählt: `King Kong` ist nicht `King und Kong`. Fehlt es, ist das ein
  Vorschlag ohne Häkchen. `???` und `!!!` zählen als Wörter (`Die drei ???`, `Die drei !!!`). Unterscheiden sich zwei Namen nur
  durch ein Leerzeichen und haben beide Ordner dieselben Nummern, ist auch das nur ein Vorschlag (`Miracleman`, `Miracle
  Man`) – außer ein Großbuchstabe im Wort (`OnkelDagobert`) zeigt, dass das Leerzeichen verloren ging. In `_deu` wurden
  damit 13 von 256 sicheren Zusammenlegungen zu Vorschlägen.
- **E4:** `Batman v2 003` ist Heft 3 von „Batman v2“, kein Doppelband 2/3 von „Batman“; ebenso `Earth 2 03`.
- **E8:** Ein von Hand eingegebener Name landet nicht mehr in einem Ordner, dem nur das `und` fehlt.
- **E11:** Antwortet die Freigabe während des Rückgängigs nicht mehr, bleibt das Protokoll, wie es ist. Namen in anderer
  Unicode-Form (macOS) werden gefunden. Ein Buch, das trotz Fehlermeldung am neuen Platz liegt, gilt als verschoben.

**Bewusst geblieben (E6):** Der besser geschriebene Name gewinnt auch gegen den volleren Ordner. Ein einzelner falsch
getrennter Ordner (`Bat Man`) würde also `Batman` umbenennen; dann das Häkchen wegnehmen. In der Serienansicht stehen
`Miracleman` und `Miracle Man` in einer Kachel.

### Nach 1.7.0 (31.12.2026)

An Marcs Sammlung gefunden, jeweils mit einem Test, der vorher rot war:

- **E7, Zahl im Seriennamen:** `Die Abenteuer der 3 A` (Bände 1–5) und `Die Abenteuer der 3A` (6–9) galten als Ordner mit
  demselben Band, weil die 3 als Bandnummer gelesen wurde. Jetzt zählt die Zahl hinter dem Ordnernamen (`name::volume_in`).
- **E7, Bandwort am Ende:** `Barfuss durch Hiroshima Bd` ist der Ordner zu `Barfuss durch Hiroshima_Bd 1`. Ein Wort wie `Bd`,
  `Band`, `Nr`, `Vol` am Ende zählt nicht zum Namen, wenn in der Mehrzahl der Bücher eine Nummer darauf folgt
  (`name::without_marker`); `Doktor No` bleibt also ein Name. Es bleibt der Ordner ohne dieses Wort.
- **Dasselbe Buch:** Haben beide Ordner denselben Band **mit demselben Titel** (ab 8 Zeichen), sprechen die gleichen Nummern
  nicht mehr gegen dieselbe Serie.
- „Comics neu gruppieren“ sagt im Dialog, dass „Lose Comics gruppieren“ die Bücher einer Serie zusammenlegt.

Gemessen an 54 863 Namen aus `_deu`, alter gegen neuen Stand: 21 sichere Paare mehr (245 → 266), 14 Vorschläge mehr
(58 → 72), kein Paar fällt weg.

## 7. Nicht geprüft

- echtes NAS, shfs (Unraid), Docker (auf dem Mac lief beim Abschluss kein Docker-Dienst),
- die Übersetzungen durch Muttersprachler,
- mehrere oberste Ordner mit gleichen Serien außerhalb der Tests: Zusammengelegt wird nur innerhalb eines Zweigs.
