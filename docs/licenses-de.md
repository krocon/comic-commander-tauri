# Lizenzen

[English](licenses.md) · **Deutsch**

> Lesbare Übersicht. Die vollständigen Lizenztexte aller Bestandteile stehen in
> [`THIRD-PARTY-NOTICES.txt`](../THIRD-PARTY-NOTICES.txt) – erzeugt von `pnpm notices`
> (`scripts/notices.mjs`), von `pnpm check` auf Aktualität geprüft und in jedem Paket und im Container-Image
> enthalten. Diese Seite erklärt, was daraus folgt; sie ist keine Rechtsberatung.

## Comic Commander selbst

**MIT** (`LICENSE`, © Marc Kronberg). Steht in `package.json`, `Cargo.toml` (App und Server) und
`tauri.conf.json` (`bundle.license`); der Dialog „About“ nennt Version und Lizenz.

Code aus **files-and-folders-tauri** (gleicher Autor, MIT) ist mit Herkunftsvermerk im Modulkopf übernommen
(`//! Übernommen aus files-and-folders-tauri …`). Die **GuiExpert Table** (`@guiexpert/table`,
`@guiexpert/angular-table`) stammt vom selben Autor und steht unter MIT.

## Fremde Bestandteile im Überblick

| Bestandteil | Wofür | Lizenz | Pflicht beim Weitergeben |
|---|---|---|---|
| Rust-Crates (≈ 460, je nach Plattform ein Teil davon) | Kern, Tauri, Server | überwiegend MIT / Apache-2.0, einige BSD, ISC, Zlib, Unicode, MPL-2.0 | Lizenztexte mitliefern → `THIRD-PARTY-NOTICES.txt` |
| Angular, GuiExpert Table, Tauri-API, RxJS, tslib (npm, 9 Pakete) | Oberfläche | MIT, Apache-2.0 (RxJS), 0BSD (tslib), Tauri-API MIT OR Apache-2.0 | Lizenztext mitliefern |
| **UnRAR-Quellen** (`unrar-ng-sys`) | CBR/RAR lesen | **unRAR-Lizenz** (die Rust-Bindung selbst MIT OR Apache-2.0) | s. unten |
| **hayro** (+ `hayro-*`) | PDF: Seitenzahl, Cover, Seiten rendern | Apache-2.0 OR MIT; enthält die 14 Standard-PDF-Schriften (aus PDFium/Foxit, BSD-3-Clause) und ein CMYK-Profil (CC0) | Lizenztexte mitliefern, auch den der Schriften |
| `sevenz-rust2` | CB7/7z lesen | Apache-2.0 | Lizenztext und ggf. NOTICE mitliefern |
| `zip`, `tar`, `flate2`, `image`, `quick-xml` | Archive, Bilder, ComicInfo | MIT bzw. MIT OR Apache-2.0 | Lizenztext mitliefern |
| `sha2`, `trash` | Duplikate: Prüfsummen, Papierkorb | MIT OR Apache-2.0 bzw. MIT | Lizenztext mitliefern |
| **Font Awesome 4.5.0** (`src/assets/font-awesome-4.5.0`, nur `woff2` + CSS) | Icons | Schrift SIL OFL 1.1, CSS MIT | Lizenzhinweis mitliefern (im Notices-Text); die Schrift nicht einzeln verkaufen |
| MPL-2.0-Crates (unverändert) | Abhängigkeiten von Tauri/WebView | MPL-2.0 | Hinweis, wo der Quelltext liegt (crates.io) – steht im Kopf der Notices |

Neue Abhängigkeiten kommen nur mit Begründung in `docs/architecture.md` („Abhängigkeiten“) ins Projekt; danach
`pnpm notices`.

## RAR: die unRAR-Lizenz

CBR-Bücher werden mit den offiziellen UnRAR-Quellen von Alexander Roshal gelesen (über die Crate `unrar-ng-sys`,
das einzige FFI im Projekt – 003 E6). Deren Lizenz ist **keine** Open-Source-Lizenz im Sinne der OSI, erlaubt
aber genau das, was Comic Commander tut:

- Die Quellen dürfen in jeder Software verwendet werden, um RAR-Archive zu **entpacken** – auch in Software, die
  weitergegeben wird, kostenlos und ohne Gebühr.
- Sie dürfen **nicht** benutzt werden, um den RAR-Kompressionsalgorithmus nachzubauen oder ein RAR-kompatibles
  **Packprogramm** zu entwickeln. Comic Commander erzeugt nirgends RAR-Dateien und darf es auch künftig nicht mit
  diesem Code.
- Wer die Software weitergibt, muss darauf hinweisen, dass sie UnRAR-Quellen enthält, und den Lizenztext
  beilegen – beides steht in `THIRD-PARTY-NOTICES.txt` (Abschnitt `unrar-ng-sys`).

Folge für die Verteilung: Paketquellen, die ausschließlich OSI-Lizenzen zulassen (z. B. Debian *main*, Fedora),
nehmen die App so nicht auf; die eigenen Pakete, Homebrew-Casks, winget, das Container-Image auf GHCR und Unraid
sind davon nicht betroffen. Ein Build ohne RAR wäre möglich (Feature-Schalter um `book/rar.rs`), ist aber nicht
eingerichtet.

## PDF: hayro

PDF-Dateien werden mit **hayro** gelesen und gerendert – reines Rust, **Apache-2.0 OR MIT**, statisch gelinkt.
Es wird **keine** Bibliothek mitgeliefert, die eigene Pflichten auslöst (kein PDFium, kein MuPDF/AGPL, kein
Poppler/GPL – Entscheidung 006 E1). Zu tun ist nur, was für jede MIT/Apache-Abhängigkeit gilt: Lizenztext
beilegen. hayro bringt die 14 Standardschriften mit, die jeder PDF-Leser haben muss (aus PDFium, © PDFium
Authors/Foxit, BSD-3-Clause) – diese Lizenz verlangt ihren Hinweis in Binärverteilungen, er steht deshalb in
`THIRD-PARTY-NOTICES.txt` (Abschnitt `hayro-interpret`). In ein PDF eingebettete Schriften und Bilder gehören zum
Buch des Nutzers, nicht zur App.

## Bilder und Texte im Repository

| Inhalt | Herkunft | Status |
|---|---|---|
| App-Icon, Logo (`src-tauri/icons/source/app-icon.svg`, `docs/logo-5farbig.svg`) | Marc Kronberg | Teil des Projekts (MIT) |
| Holz der Regalansicht (`src/assets/shelf/*.webp`) | eigene Texturen; Aufbau nach einem Tutorial von Naldz Graphics, Maße an Fotos des iBooks-Regals gemessen (nur Zahlen, keine Pixel) – `src/assets/shelf/README.md` | Teil des Projekts |
| Titelbild im README (`docs/images/comic-commander.png`) | Marc Kronberg; die Cover darin sind gemeinfreie Golden-Age-Hefte | Teil des Projekts |
| Test-Comics für Screenshots und Messungen | Internet Archive: gemeinfreie Hefte und *Pepper&Carrot* (David Revoy, CC BY 4.0) – **nicht im Repository**, Liste und Pflicht-Namensnennung in `docs/test-comics/QUELLEN.md` | bei Screenshots mit *Pepper&Carrot* die Namensnennung übernehmen |
| Test-Archive unter `src-tauri/testdata/` | per Generator erzeugt (eigene Pixel) bzw. aus files-and-folders-tauri | Teil des Projekts |

Die Comics der Nutzer bleiben ihre Sache: Comic Commander liest sie nur, lädt nichts hoch und schreibt nichts in
die Comic-Ordner. Zwei Dinge geschehen nur auf ausdrücklichen Wunsch: doppelte Exemplare in den Papierkorb oder einen Dubletten-Ordner legen
(Desktop-App) und Cover neben ihre Bücher schreiben (Einstellung „Neue Cover neben die Bücher schreiben“,
normalerweise aus).

## Was ein Release enthalten muss

- `LICENSE` und `THIRD-PARTY-NOTICES.txt` – die Pakete (`bundle.licenseFile`, `bundle.resources`) und das
  Container-Image (`/app/`) bringen beide mit.
- Keine weiteren Dateien: es werden keine fremden Programme oder dynamischen Bibliotheken beigelegt (WebView2,
  WebKitGTK und die System-WebView gehören zum Betriebssystem bzw. werden vom Installer nachgeladen).

Prüfen vor einem Release: `pnpm notices:check` (Teil von `pnpm check`).
