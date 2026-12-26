/**
 * Lets the browser save `text` as the file `name` (design 009 E5: the export of the settings
 * in a browser; design 018 C.4: the clean-up script). The link and its object URL exist only for the click.
 */
export function downloadText(
  doc: Document,
  name: string,
  text: string,
  type = 'application/json',
): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = doc.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  doc.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
