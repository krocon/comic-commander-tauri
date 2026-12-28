# Prompt 020: Duplikate – der Cache hält auch eine große Sammlung, weniger Bücher ganz lesen

> Braucht: 010, 018 (samt Nachträgen §6b/§6c, Stand 1.4.3) · Umfang: M · Branch `fix/duplikat-cache`
> Gemeinsame Regeln: [`000-arbeitsweise.md`](000-arbeitsweise.md). Zuerst lesen:
> [`done/018-dubletten-anderer-scan.design.md`](done/018-dubletten-anderer-scan.design.md) (A, E4, §6b, §6c) und
> `docs/architecture.md` A74, A85, A86.
> **Teil A ist der Fix** und kann allein ausgeliefert werden. **Teil B** ist eine Beschleunigung und wird nur
> eingebaut, wenn die Messung sie trägt.

## Ziel

Was die Duplikatsuche einmal gelesen hat, geht nicht mehr verloren – egal, wie groß die Sammlung ist. Und Phase 4
liest weniger Bücher ganz, ohne dass Dubletten unbemerkt durchrutschen.

## Befund (28.12.2026, Marcs Unraid-Server)

102 090 Bücher in einer Kategorie; Phase 4 („Alle Seiten der möglichen Treffer werden verglichen“): **52 635
Kandidaten**, bei 5 910 noch etwa 9 h, Dauer bis dahin 11 h 33 min. Das sind rund 0,7 s je Buch – die Suche hängt nicht,
es ist die Menge.

### A – Die Cache-Datei läuft auf ihre Grenze zu

`src-tauri/src/duplicates/cache.rs`: alles liegt in **einer** Datei `<app cache>/duplicates.json`, höchstens
`MAX_BYTES` = 128 MiB. `save_within` lässt bei Überschreitung zuerst die anderen Kategorien weg, dann
`entry.seq = None` für **alle** Bücher – und überschreibt damit den letzten guten Stand.

Geschätzt (nicht an der echten Datei gemessen; ~450 Byte Grundlast je Buch bei kurzem Pfad, 16 Zeichen je Seite):

| Seiten je Kandidat im Schnitt | Dateigröße |
|---|---|
| 50 | ~88 MiB |
| 60 | ~97 MiB |
| 80 | ~114 MiB |
| ~95 | **Grenze: alle Seitenfolgen fallen weg** |

Folgen:

- Ein einziges Buch zu viel, und die Arbeit vieler Stunden ist weg. Der laufende Durchgang merkt nichts davon (er
  arbeitet im Speicher), der nächste liest alle Kandidaten neu. Niemand erfährt es: es gibt keine Meldung.
- Eine zweite große Kategorie verdrängt die erste schon vorher.
- `jobs/duplicates.rs` kopiert alle 3 Minuten (`SAVE_EVERY`) den ganzen Cache und schreibt die ganze Datei neu, auch
  wenn nur wenige Bücher dazukamen – auf dem NAS bis zu ~100 MB je Mal, viele Stunden lang.

### B – Die Hälfte der Sammlung ist Kandidat

`duplicates/candidates.rs`: Kandidaten sind Paare mit ähnlicher Titelseite (≤ `TITLE_BITS` = 10) **oder** gleichem
lockerem Schlüssel (`name_key::loose_key`: ohne Jahr, Verlag, Gruppe, Bandtitel) **oder** gleicher Serie + Nummer aus
der ComicInfo. *Vermutung, nicht gemessen:* der Namensschlüssel treibt die Zahl – `Batman 1` von 2011 und von 2016
haben denselben, ebenso die Ausgaben in verschiedenen Sprachen.

## Anforderungen

### A – Cache (Fix)

1. **Kein Alles-oder-nichts.** Reicht der Platz nicht, fällt nur so viel weg wie nötig. Nie wird ein Stand mit
   Seitenfolgen durch einen ohne ersetzt, solange welche hineinpassen.
2. **Platz für Marcs Sammlung mit Reserve:** 200 000 Bücher mit je 100 Seiten Seitenfolge in einer Kategorie, dazu
   eine zweite Kategorie, müssen vollständig hineinpassen. Weiter gilt eine feste Obergrenze: die Datei ist Eingabe
   wie jede andere (fail-closed, kaputt → `.bad`).
3. **Nichts Vorhandenes geht verloren:** eine `duplicates.json` der Version 1.4.3 wird übernommen. `VERSION`
   einfach zu erhöhen, würde sie verwerfen – das ist nicht erlaubt. Die alte Datei wird erst entfernt, wenn der neue
   Stand sicher geschrieben ist.
4. **Zwischenspeichern bleibt** (höchstens etwa 3 Minuten Verlust bei Absturz oder Neustart des Containers) und
   kostet weniger: nicht mehr alles neu schreiben, wenn nur wenige Bücher dazukamen. Ein Abbruch mitten im Schreiben
   lässt den alten Stand lesbar.
5. **Sichtbar statt still:** konnte der Cache nicht oder nicht ganz gespeichert werden, sagt es das Ergebnis der Suche
   (Text in beiden Katalogen, ohne Pfade).
6. Unverändert: Einträge gelten nur für genau einen Zustand der Datei (`Key`), Bücher, die der Scan nicht mehr
   kennt, und gelöschte Kategorien verschwinden, und der Löschjob (`jobs/dedupe.rs`) liest den Cache weiterhin nie.

### B – Weniger Kandidaten (nur nach Messung)

1. **Zuerst zählen, dann ändern.** Werkzeug oder `#[ignore]`-Test nach dem Muster von `done/018-messung/`: Kandidaten
   je Grund (nur Titel, nur Name, nur ComicInfo, mehrere) und je Grund, wie viele am Ende `Same`, `Contained` oder
   `Partial` ergeben. Das muss mit Marcs vorhandenem Cache gehen, **ohne ein Buch zu öffnen**.
2. Hält sich die Vermutung: ein Paar, das **nur** der Name verbindet, wird nicht gelesen, wenn beide Titelseiten
   bekannt sind und klar verschieden aussehen **und** ein zweites Merkmal dagegen spricht (Seitenzahl, verschiedenes
   Jahr im Namen oder in der ComicInfo). Schwellen aus der Messung, nicht geraten.
3. Fehlt ein Merkmal (Titel flach, unbekannt oder nur aus dem Cover geraten), bleibt das Paar Kandidat.
4. Die Suche sagt, wie viele Paare sie so ausgelassen hat.
5. Verliert die Regel in der Messung mehr als einzelne echte Treffer, wird sie **nicht** eingebaut; Zahlen und
   Begründung kommen ins Design-Dokument.

## Entscheidungsfragen

| Nr. | Frage | Empfehlung |
|---|---|---|
| E1 | Aufbau des Caches: Grenze nur anheben · eine Datei je Kategorie · Seitenfolgen getrennt und in Teilen (z. B. 256 Dateien nach Hash des Pfads, nur geänderte schreiben) · SQLite | Seitenfolgen getrennt, je Kategorie in Teilen: erfüllt A1–A4 ohne neue Abhängigkeit. Nur anheben verschiebt das Problem |
| E2 | Format der Seitenfolgen: Hex in JSON (16 Zeichen je Seite) oder binär (8 Byte) mit Kopf, Version und Prüfsumme | Binär nur, wenn die Messung von Größe oder Ladezeit es verlangt; sonst JSON, weil Prüfung und `.bad` schon da sind |
| E3 | Obergrenze gesamt und was zuerst weicht | Andere Kategorien vor der eigenen, dann Seitenfolgen einzeln; Fingerabdrücke zuletzt |
| E4 | Rückweg auf 1.4.3: die alte Version findet ihre Datei nicht mehr | hinnehmen, in den Release-Notes nennen |
| E5 | „Cache leeren“ (`AppCore::clear_cache`) kennt nur Cover und Seiten, der Duplikat-Cache bleibt dabei liegen: so lassen oder eigener Knopf? | So lassen: er kostet Stunden, nicht Platz. Falls ein Knopf kommt, dann eigens beschriftet und nie Teil von „alles“ |
| E6 | Teil B überhaupt? | nach Messung B1 mit Marc entscheiden |

## Tests (zuerst, rot)

- **Der Fehler selbst:** Cache mit Seitenfolgen knapp über der Grenze speichern und laden – heute sind alle weg,
  danach höchstens die überzähligen. Mit kleiner Grenze testen (`save_within` nimmt sie schon als Argument), nicht mit
  128 MiB.
- Übernahme einer Datei der Version 1 (kleine Testdatei in `src-tauri/testdata/`): Teil-Hashes, Fingerabdrücke,
  Seitenfolgen und gemerkte Fehler sind da; ein zweiter Lauf öffnet kein Buch.
- Kaputter, abgeschnittener, zu großer oder fremder Teil: nur dieser Teil fehlt, die Suche läuft weiter.
- Absturz zwischen zwei Teilen beim Schreiben: alter oder neuer Stand je Teil, nie ein halber.
- Nur geänderte Teile werden geschrieben.
- Zwei Kategorien, gelöschte Kategorie, Ordner nicht beschreibbar (→ Hinweis, Ergebnis trotzdem da).
- Die vorhandenen Tests (`duplicates::cache`, `duplicates::tests`, `jobs`) bleiben grün.
- Teil B: Katalog mit Paaren – Neustart einer Serie, andere Sprache, derselbe Band mit anderem Cover, fehlende
  Titelseite – und gleiche Gruppen wie ohne die Regel bei allen echten Treffern.

## Akzeptanzkriterien

- [ ] 200 000 Bücher zu je 100 Seiten (erzeugt, ohne Bilder) werden gespeichert und vollständig geladen; Größe,
      Speicherbedarf, Zeit für Laden und Zwischenspeichern stehen im Design-Dokument, alt gegen neu.
- [ ] Nach dem Update auf Marcs Server öffnet ein neuer Lauf unveränderte, schon gelesene Bücher nicht noch einmal.
- [ ] Container mitten in Phase 4 beendet: der nächste Lauf verliert höchstens die letzten Minuten.
- [ ] Wird etwas nicht gespeichert, steht es im Ergebnis – deutsch und englisch.
- [ ] Teil B: Messung liegt vor und die Entscheidung (eingebaut oder verworfen) ist begründet.
- [ ] `pnpm check` grün; `docs/architecture.md` (A74), 018-Design und `prompts/README.md` nachgeführt.

## Was nicht geändert werden darf

- **Jede Seite eines Kandidaten wird weiter gelesen** (018 §6c): Prüfsummen aus dem Archiv-Verzeichnis ersetzen das
  Lesen nicht. Das Aufräum-Skript des Servers verlässt sich darauf.
- Der Server löscht nie ein Buch; nichts wird in die Comic-Ordner geschrieben.
- Dateinamen aus Marcs Sammlung (auch die `duplicates.json` selbst) nicht einchecken, nur Zahlen und Muster.

## Nicht im Umfang

Mehr als 4 Leser gleichzeitig, schnelleres Dekodieren, Suche über mehrere Kategorien, Ergebnis der Suche über einen
Neustart hinweg aufheben.
