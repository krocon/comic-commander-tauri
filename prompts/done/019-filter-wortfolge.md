# Prompt 019: Filter – Wortfolge in Anführungszeichen

> Braucht: 004 (Filter), 011 (Feld-Begriffe) · Umfang: S · Branch `feat/filter-wortfolge` · reines Frontend (Phase 2
> entfällt; Phasen 1 und 3 dürfen zusammengelegt werden – im Design festhalten)
> Gemeinsame Regeln: [`000-arbeitsweise.md`](000-arbeitsweise.md). Vorgänger: `done/004-cover-grid.design.md` (Filter
> `+/-`, legacy §6), `done/011-metadaten-serien.design.md` E8 (Feld-Begriffe, `"…"` für Werte mit Leerzeichen).

## Ziel

Im Filter des Cover-Grids eine **Wortfolge** suchen: `'der planet ohne'` zeigt nur Comics, in deren Pfad die Wörter
„der“, „planet“, „ohne“ **genau in dieser Reihenfolge hintereinander** stehen. `-'der planet ohne'` schließt genau
diese Comics aus. Einfache und doppelte Anführungszeichen bedeuten dasselbe: `"der planet ohne"`.

## Bestand

- `features/grid/filter-logic.ts` (rein, Katalog `filter-logic.cases.json`): Begriffe durch Leerzeichen getrennt;
  `+wort` muss, `-wort` darf nicht, alle übrigen: mindestens einer (ODER). Verglichen wird als **Teilzeichenkette**
  (`key.includes`) gegen `filterKey(book)` = `relPath` in NFC und Kleinbuchstaben (`category/book-order.ts`).
- Heute zerfällt `'der planet ohne'` in drei ODER-Begriffe `'der`, `planet`, `ohne'` – die Anführungszeichen werden
  mitgesucht. `der planet ohne` trifft jedes Buch mit „der“ **oder** „planet“ **oder** „ohne“; `+der +planet +ohne`
  kennt keine Reihenfolge. Und in Marcs Sammlung heißt dasselbe Buch mal `Der Planet ohne …`, mal `Der_Planet_ohne_…`
  – eine Teilzeichenkette mit Leerzeichen träfe nur die erste Schreibweise.
- `"…"` gibt es schon, aber nur als Wert eines Feld-Begriffs (`series:"im roten bereich"`); ein nicht geschlossenes
  Anführungszeichen nimmt den Rest der Eingabe.
- `GridStore` (`grid.store.ts`): `parseFilter(appliedFilter())`, dann je Buch `matchesFilter(keyOf(b), …)`; der
  Schlüssel wird je Buch-Objekt einmal gebildet (`WeakMap`) – Vorgabe aus 004: 50 000 Bücher in < 50 ms.

## Anforderungen

1. **Syntax:** `'…'` und `"…"` sind eine Wortfolge; davor wie bei Wörtern `+` (muss) oder `-` (darf nicht), ohne
   Vorzeichen gehört sie zur ODER-Gruppe. Beliebig mischbar: `+'der planet ohne' -'band 2' asterix year:1990-1999`.
2. **Bedeutung:** Die Wörter der Folge stehen im Pfad des Buchs **direkt hintereinander in dieser Reihenfolge**. Ein
   *Wort* ist eine Folge aus Buchstaben und Ziffern (Unicode); alles andere trennt – Leerzeichen, `_`, `-`, `.`, `,`,
   Klammern, auch der Ordnertrenner. `'der planet ohne'` trifft also `Der_Planet_ohne_Wiederkehr.cbr`,
   `Der Planet ohne Wiederkehr.cbz` und `der-planet-ohne.pdf`, aber nicht `Der rote Planet ohne …` und nicht
   `Planet ohne der …`. Groß/klein und NFC/NFD wie bisher egal.
3. **Ganze Wörter:** Innerhalb der Folge zählen ganze Wörter – `'der planet'` trifft nicht `Wunder_Planeten`. Eine
   Folge aus einem Wort (`'der'`) ist damit die Suche nach dem ganzen Wort – das gab es bisher nicht.
4. **Beim Tippen:** Solange das Anführungszeichen nicht geschlossen ist, nimmt die Folge den Rest der Eingabe (wie
   bei `series:"…`), und ihr **letztes Wort darf ein Wortanfang** sein – `'der planet o` zeigt schon die Treffer,
   die Liste springt beim Tippen nicht auf leer. Geschlossen gilt Regel 3.
5. **Anführungszeichen sicher erkennen:**
   - Eine Folge beginnt nur am **Anfang eines Begriffs** (nach Leerraum, optional nach `+`/`-`). Ein Apostroph im
     Wort bleibt Teil des Worts: `d'artagnan`, `rock'n'roll`, `l'incal` suchen wie bisher.
   - Sie endet am nächsten **gleichen** Zeichen, dem Leerraum oder das Ende folgt – so darf `"l'incal noir"` einen
     Apostroph enthalten und `'rock'n'roll band'` auch.
   - Typografische Zeichen gelten wie die geraden (`„ “ ” ‚ ‘ ’ « »`): macOS ersetzt beim Tippen gern automatisch.
     Zusätzlich prüfen, ob das Filterfeld die automatische Ersetzung abschalten kann (E3).
   - Leere Folgen (`''`, `""`, `-''`) werden ignoriert wie ein einzelnes `+`.
6. **Feld-Begriffe** nehmen beide Zeichen: `series:'im roten bereich'` = `series:"im roten bereich"`. Ihre Bedeutung
   bleibt (Teilzeichenkette im Feld) – die Wortfolge gilt für den Pfad (E4).
7. **Kompatibel:** Jeder Fall des Katalogs `filter-logic.cases.json` und der Specs zu 011 bleibt grün. Gespeicherte
   Filter (Ansichtszustand, Anfangsfilter einer Kategorie) ohne Anführungszeichen am Begriffsanfang verhalten sich
   unverändert.
8. **Schnell:** Die Vorgabe aus 004 gilt weiter, gemessen jetzt mit 80 000 Büchern (Marcs Sammlung: 79 300). Idee
   fürs Design: je Buch ein zweiter Schlüssel, nur wenn eine Wortfolge im Filter steht, einmal je Buch-Objekt – die
   Wörter des Pfads mit je einem Leerzeichen verbunden und umrahmt (`" b bessy 005 bessy im tal … cbr "`). Dann ist
   eine Wortfolge **ein** `includes(' der planet ohne ')`, die offene Folge `includes(' der planet o')`.
9. **Sichtbar machen:** Platzhalter und Tooltip des Filterfelds (`grid-texts.ts` + `.de.ts`, heute
   `Filter  (+muss  -nicht)`) nennen die Wortfolge kurz; `README.md` und `README-de.md` („Cover-Grid“, Filter) mit
   Beispiel. Kein neuer Dialog, keine neue Einstellung.

## Entscheidungsfragen

- **E1** „In genau der Reihenfolge“ = **direkt hintereinander** (Vorschlag, so liest man Anführungszeichen überall)
  oder nur „in dieser Reihenfolge, anderes darf dazwischen stehen“? Mit Marc klären, bevor der Katalog steht.
- **E2** Ganze Wörter (Regel 3) mit Wortanfang nur bei offener Folge (Regel 4) – oder das letzte Wort immer als
  Wortanfang, oder überall Teilzeichenketten wie der übrige Filter? Vorschlag wie oben; an echten Namen prüfen
  (`der` in `wunder`, `band 1` gegen `band 10`).
- **E3** Typografische Anführungszeichen: nur beim Parsen gleichsetzen oder zusätzlich die Ersetzung im Feld
  abschalten (was geht in WKWebView, WebView2, WebKitGTK und im Browser der Server-Hülle)?
- **E4** Soll die Wortfolge auch in Feld-Begriffen als Wortfolge gelten (`series:'der planet'` = ganze Wörter) oder
  dort alles bleiben, wie es ist? Vorschlag: bleibt – `series:` vergleicht schon einen normalisierten Schlüssel.
- **E5** Ziffern und Buchstaben: ist `005` ein Wort und `5` ein anderes (Vorschlag: ja, keine führenden Nullen
  wegdeuten), sind `band1` und `band 1` verschieden (Vorschlag: ja)?

## Tests

- **Katalog** (`filter-logic.cases.json`, neue Fälle neben den alten): Marcs Beispiel in allen Schreibweisen
  (Leerzeichen, `_`, `-`, gemischt, NFD-Umlaut); Reihenfolge vertauscht und Wort dazwischen = kein Treffer; `+`, `-`
  und ohne Vorzeichen; zwei Folgen; Folge + Wort + Feld-Begriff; ein Wort als Folge; Folge über den Ordnertrenner;
  offene Folge mit Wortanfang; leere Folge; beide Zeichen und die typografischen; Apostroph im Wort und in der Folge;
  `-` innerhalb der Folge (`'spider-man 2'`); Ziffern (`'band 1'` gegen `Band 10`, `Band 01`).
- `filter-logic.spec.ts`: `parseFilter` liefert die Folgen getrennt von den Wörtern; `isEmptyFilter`;
  `matchesFilter` ohne zweiten Schlüssel, wenn keine Folge im Filter steht.
- `grid.store`: der zweite Schlüssel entsteht nur bei Bedarf und einmal je Buch; Zeitmessung mit 80 000 Büchern
  (Wert ins Design).
- Ende-zu-Ende: Tippen im echten Fenster – Treffer erscheinen schon bei offener Folge, kein Flackern; Filter im
  Ansichtszustand übersteht den Neustart; Serien- und Ordneransicht (Gruppen ohne Treffer verschwinden, 011 E8).

## Akzeptanzkriterien

- [ ] `'der planet ohne'` und `"der planet ohne"` zeigen genau die Comics, in deren Pfad diese drei Wörter direkt
      hintereinander stehen – gleich, ob mit Leerzeichen, `_` oder `-` geschrieben.
- [ ] `-'der planet ohne'` zeigt alle übrigen; `+'…'` lässt sich mit Wörtern, `+/-` und Feld-Begriffen mischen.
- [ ] Beim Tippen einer Folge verengt sich die Liste Zeichen für Zeichen; `Esc` leert den Filter wie bisher.
- [ ] `d'artagnan` und andere Namen mit Apostroph filtern wie vorher; alle alten Katalog-Fälle grün.
- [ ] Platzhalter/Tooltip und beide READMEs nennen die Wortfolge; Texte Englisch und Deutsch.
- [ ] 80 000 Bücher: Filter mit Wortfolge innerhalb der Vorgabe aus 004 (Messwert dokumentiert).

## Nicht im Umfang

- Umlaute falten (`ä` = `ae`), Tippfehler tolerieren, Platzhalter (`*`), reguläre Ausdrücke.
- Klammern und ODER/UND-Gruppen über das Bestehende hinaus.
- Der Filter anderer Listen (Duplikate, Befehlspalette).
