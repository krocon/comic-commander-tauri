/**
 * Lets the browser save what `url` answers (design 016 E7) – the server sends a book with
 * `Content-Disposition: attachment`. A link with `download` never leaves the app, also not when
 * the server answers with an error. The element exists only for the click.
 */
export function startDownload(doc: Document, url: string): void {
  const link = doc.createElement('a');
  link.href = url;
  link.download = '';
  link.hidden = true;
  doc.body.append(link);
  link.click();
  link.remove();
}
