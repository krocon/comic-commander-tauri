# Werbeseite krocon.de/products/comiccommander

Eine statische, **dunkle** Seite auf Englisch (Prompt 044): `index.html` mit CSS inline, **ohne JavaScript, ohne
Webfonts, ohne Tracker, ohne Anfragen an fremde Server**. Die Bilder liegen in `img/` neben der Seite. Farben aus den
fünf Tönen des Logos (`docs/logo-5farbig.svg`, in der Seite inline; `favicon.svg` = dasselbe Logo).

## Hochladen

Kein Build-Schritt: `index.html`, `privacy.html`, `favicon.svg` und `img/` in den Ordner `/products/comiccommander` des Webspaces
kopieren (z. B. per FTP mit FnF: `Ctrl+K` / `⌘K`). Danach ist die Seite unter
`https://krocon.de/products/comiccommander/` erreichbar. Serverlogik gibt es keine.

```
/products/comiccommander/index.html
/products/comiccommander/privacy.html   (Datenschutz der App, PrivacyUrl bei winget)
/products/comiccommander/favicon.svg
/products/comiccommander/img/*.webp   (sieben Bilder, zusammen ~1 MB)
/products/comiccommander/img/grid.png   (nur Vorschaubild beim Teilen, og:image)
```

## Hinweise

- **Bilder der App** (`grid`, `shelf`, `view`): macOS-Fensteraufnahmen mit transparentem Schatten (1217 × 744 bzw.
  1216 × 736) – sie brauchen keinen Rahmen. `grid.webp` steht zweimal auf der Seite: oben ganz, bei Feature 1 als
  vergrößerter Ausschnitt per CSS (`.shot.detail`, Werte im Kommentar). Neue Aufnahmen mit `cwebp -q 90` umwandeln;
  bei anderem Maß `width`/`height` der `<img>` und den Ausschnitt anpassen.
- **Bilder des Servers** (`nas-browser`, `nas-tablet`, `import`, `duplicates`): echte Aufnahmen aus dem Container
  (1.6.0, 29.12.2026) mit selbst gezeichneten Covern erfundener Serien – keine fremden Rechte. Adressleiste und
  Tablet-Rahmen sind CSS.
- **Open-Graph-Bild** (Vorschau beim Teilen): `https://krocon.de/products/comiccommander/img/grid.png` – passt nur,
  wenn die Seite wirklich dort liegt; sonst `og:url`/`og:image` im Kopf anpassen.
- **Rechtliches:** Fuß und FAQ sagen, dass die App nur für selbst gescannte, DRM-freie oder frei lizenzierte Comics
  gedacht ist und keine Raubkopien unterstützt; die Cover in den Screenshots gehören den Verlagen. Impressum:
  Link im Fuß auf `https://krocon.de/#imprint`.
- **Datenschutz der App:** `privacy.html` – die Adresse steht als `PrivacyUrl` im winget-Manifest und muss stabil
  bleiben. Ändert sich, was App oder Server speichern, löschen oder im Netz tun, die Seite samt Datum mitziehen.
- **Datenschutz der Webseite:** keine Cookies, kein JavaScript, keine fremden Server – nur die Zugriffsprotokolle des Webservers.
- **Links ins Repo:** die README und die Anleitungen (`docs/server.md`, `docs/unraid.md`) sind seit 07.12.2026
  englisch, die deutschen Fassungen heißen `…-de.md`; der Abschnitt zum Selberbauen ist `#development`.
- **Texte ändern:** direkt in `index.html`. Was die Seite verspricht, muss der Stand halten (Formate, Plattformen,
  Sprachen, Signierung) – gleiche Aussagen wie in der README der App.
- **Stand 31.12.2026:** Die Seite beschreibt Release 1.7.0. Bei einem neuen Release anpassen: die Version unter den
  Knöpfen oben, den Abschnitt „New in 1.7“ (`#new`, auch in der Navigation) und den Hinweis im Abschnitt `#nas`, dass
  das Einsortieren noch nicht auf einem echten Unraid geprüft ist (Checkliste in `docs/unraid.md`).
- Lokal ansehen: `site/index.html` im Browser öffnen.
