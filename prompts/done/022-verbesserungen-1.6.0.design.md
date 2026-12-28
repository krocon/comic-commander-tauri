# Design 022: Verbesserungen für 1.6.0

Auftrag (Marc, 28.12.2026, „Comic Commander Verbesserungen“): Filter, Gruppierung, Threads, Einstellungsdialog,
„Über“-Dialog, 41 Sprachen, „Comics neu gruppieren“ mit Rückgängig. Selbständig in `main`, ohne Freigabe nach dem Design.
Kleinigkeiten stehen in §3; die Entscheidungen betreffen die beiden großen Teile.

## 1. Neu gruppieren

- **E1 Nur ganze Serienordner.** Verschoben wird der Ordner mit allem darin, Namen bleiben. Das Ziel ergibt sich aus der
  gelernten Regel des Zweigs (021 E3) und der gewünschten Form; „keine Ordner“ gibt es nicht.
- **E2 Was ein Buchstabenordner ist**, entscheidet nicht der Name allein: `a/ao/Ao no Exorcist` und `d/do/do` sehen gleich
  aus. Er ist einer, wenn er so aussieht und seine Bücher nicht überwiegend so heißen wie er, oder wenn seine Unterordner
  zu den Buchstaben passen. An der echten Liste (`_deu`, 11 847 Serienordner) stimmt das ohne Ausnahme.
- **E3 Unklares bleibt.** Lose Bücher, Haufen, Ordner mit `_` am Anfang, Import- und Dubletten-Ordner, fremde Tiefe: nichts
  davon bewegt sich, der Dialog nennt die Zahl.
- **E4 Nur umbenennen, nie zusammenlegen.** Direkt vor jedem Schritt: Ordner noch da, kein Link, Ziel frei, gleiches
  Laufwerk. Verschiebt ein Dateisystem über mehrere Platten nur einen Teil, folgt der Rest Eintrag für Eintrag
  (`move_dir::carry_rest`); bleibt etwas übrig, heißt das `moved_partly`.
- **E5 Rückgängig** steht je Kategorie im Config-Ordner und wird **vor** jedem Schritt geschrieben. Nur der letzte Lauf;
  ein abgebrochener und sein fortgesetzter Rest zählen als einer.
- **E6 Was mitgeht**: Lesestand, Cover aller Größen aller Kategorien, Fingerabdrücke, Scan-Liste samt ComicInfo. Das
  Ergebnis der letzten Duplikatsuche verfällt (seine Pfade stimmen nicht mehr), die neue Suche ist dann schnell.

Grenze je Plan: 100 000 Ordner. Gemessen: `docs/architecture.md`, „Messungen“.

## 2. Sprachen

- **E7** 41 Sprachen mit Marcs Liste aus seinen anderen Apps (`languages.ts`: Namen, Kennungen, Aliase wie `no` → `nb`).
  Englisch und Deutsch bleiben neben ihren Katalogen; die übrigen 39 sind je eine Datei `core/i18n/texts/<code>.ts`, die
  bei Bedarf geladen wird. Der Typ `Texts` macht einen fehlenden Text zum Baufehler, `src/testing/catalog-check.ts` prüft
  den Rest.
- **E8** „Wie das System“ nimmt die erste bevorzugte Sprache, die die App spricht, sonst Englisch.
- **E9** Die 39 Übersetzungen sind maschinell entstanden und von keinem Muttersprachler gelesen; das steht in der README.

## 3. Kleineres

- Filter: `göttin` findet `goettin` und umgekehrt (auch ß/ss); „Serie filtern“ schreibt den Namen als Wortfolge und das
  Feld `series:` nur, wenn der Pfad ihn nicht enthält; „Ordner öffnen“ springt in der Ordneransicht zum Buch.
- „Lose Comics gruppieren“ erkennt Bände, die je einen eigenen Ordner haben (`godzilla 01 carlsen` …).
- Threads: die Einstellung wirkt bis 16; die Automatik (höchstens 4) blieb – sie anzuheben ist Marcs Entscheidung. Dabei
  gefunden: ZIP-Bücher wurden für ein Cover ganz gelesen.
- Einstellungen: rechter Bereich mit einer Spalte für die Bedienelemente; „Über“ nennt Version, System und Kern lesbar.

## 4. Nicht geprüft

Echtes Unraid (shfs) und das NAS; Windows und Linux im Fenster; die Übersetzungen durch Muttersprachler.
