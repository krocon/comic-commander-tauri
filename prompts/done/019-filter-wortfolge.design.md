# Design 019: Filter – Wortfolge in Anführungszeichen

Auftrag: [`019-filter-wortfolge.md`](019-filter-wortfolge.md) · 26.12.2026 · Marc hat die Bearbeitung ohne Rückfragen
beauftragt; die Freigabe 🛑 entfällt, alle Entscheidungen folgen den Vorschlägen des Prompts. Phasen 1 und 3 sind
zusammengelegt, Phase 2 (Rust) entfällt.

## 1. Entscheidungen

| # | Entscheidung | Grund |
|---|---|---|
| E1 | Die Wörter stehen **direkt hintereinander** | so liest man Anführungszeichen überall; `+der +planet` gibt es schon |
| E2 | **Ganze Wörter**; nur in der offenen Folge ist das letzte Wort ein Wortanfang – und auch das nur, solange kein Trennzeichen dahinter steht (`'der ` meint schon das ganze Wort) | `der` trifft sonst `wunder`, `band 1` auch `band 10`; die Treffer werden beim Tippen nur weniger |
| E3 | Typografische Zeichen gelten beim **Lesen** des Filters; das Feld bekommt zusätzlich `autocorrect="off"` und `autocapitalize="off"` | ob eine WebView die Ersetzung damit abschaltet, ist nicht überall sicher – das Lesen trägt allein |
| E4 | In Feld-Begriffen begrenzen beide Zeichen nur den Wert, die Bedeutung bleibt (Teilzeichenkette) | `series:` vergleicht schon einen normalisierten Schlüssel |
| E5 | `005` ≠ `5`, `band1` ≠ `band 1` | nichts deuten, was nicht dasteht |
| E6 | Ein Wort sind Buchstaben, Ziffern **und kombinierende Zeichen**; eine Folge ohne Wort (`''`, `'-'`, `'🦸'`) wird ignoriert | manche Schriften haben Zeichen ohne NFC-Form; Emoji sucht man ohne Anführungszeichen |
| E7 | Wer mit einem **geraden** Zeichen beginnt, endet zuerst am nächsten geraden; nur ohne ein solches gilt ein typografisches. In `series:"…"` gilt allein das gerade, ohne Leerraum danach, wie bisher | „Serie filtern“ schreibt `series:"…"`, und Serien heißen auch `Der „Held“` |

## 2. Verträge

- `ParsedFilter` bekommt `orPhrases`, `mustPhrases`, `notPhrases`: fertige Suchtexte (`" der planet "`, offen
  `" der pla"`).
- `wordKey(key)`: die Wörter des Filterschlüssels, mit je einem Leerzeichen verbunden und umrahmt.
- `matchesFilter(key, f, values?, words?)`: `words` wird nur gefragt, wenn eine Folge im Filter steht. Fehlt es, trifft
  eine Folge nie – wie ein Feld-Begriff ohne Werte.
- `GridStore` merkt `wordKey` je Buch-Objekt (`WeakMap`), gebildet erst beim ersten Filter mit einer Folge.

## 3. Messung

`filter-logic.perf.spec.ts`, 80 000 Bücher, `+'der planet ohne' -'namen 12'`, Marcs Mac: **23 ms** je Filterlauf, der
erste mit einer Folge **63 ms** (er bildet die Wortschlüssel). Die Grenze aus 004 (< 50 ms für 50 000) gilt damit auch
für Folgen; nur der eine erste Lauf liegt darüber. Ohne Folge ändert sich nichts (50 000: 5 ms).

## 4. Prüfungen

- Katalog `filter-logic.cases.json` (`phrases`): alle Schreibweisen des Prompts, NFD, Apostrophe, offene und leere Folgen.
- Verträglichkeit: einmalig 250 689 zufällige Filter ohne Folge gegen den alten Parser verglichen – 0 Unterschiede.
- Im Browser (Server-Build, eigener Testordner): Treffer beim Tippen werden nur weniger, `"` im Grid getippt landet im
  Filter, Serien- und Ordneransicht, Neuladen behält den Filter, Esc leert ihn.
- Nicht geprüft: echtes Fenster (WKWebView, WebView2, WebKitGTK) und ob `autocorrect="off"` dort wirkt.

## 5. Grenzen

- Ein Begriff, der mit einem Anführungszeichen beginnt, war bisher ein wörtlich gesuchtes Wort und ist jetzt eine Folge –
  das gilt auch für solche gespeicherten Filter.
- `site/index.html` beschreibt die veröffentlichte Version und bekommt die Wortfolge erst mit dem nächsten Release.
