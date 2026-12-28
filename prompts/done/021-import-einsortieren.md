# Prompt 021: Import-Ordner, Einsortieren, leere Ordner (Server)

> Auftrag von Marc, 28.12.2026, im Wortlaut gekürzt. Bearbeitung „selbständig“, mit Tests. Tabu: nichts in der echten
> Sammlung ändern (`/Volumes/Media/comics` nur lesen).

1. **Import.** Neben `_Dublicates` gibt es `_Imports`; beide lässt der normale Scan aus. Der Nutzer kopiert neue Comics
   hinein und stößt den Import mit einem Knopf an. Die App untersucht sie:
   - neu → in die Struktur der Sammlung einsortieren; die Regeln dafür erkennt sie an den vorhandenen Ordnern;
   - Dublette → wie bei den normalen Dubletten (die Regeln): altes Buch ersetzen oder das neue verwerfen (löschen).
2. **Gruppierung.** Damit nicht zu viele Dateien in einem Ordner liegen, werden Unterordner angelegt – nach Regeln, die
   aus der heutigen Struktur abgeleitet sind. Vielleicht kann der Nutzer Einfluss nehmen (Regel oder Vorhandenes).
3. **Leere Ordner**, die Aufräumen oder Gruppieren zurücklässt, werden gelöscht, auch schon vorhandene – nie `_Imports`
   und `_Dublicates`.

Design und Entscheidungen: [`021-import-einsortieren.design.md`](021-import-einsortieren.design.md).
