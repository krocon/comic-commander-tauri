/**
 * Reads a `text/event-stream` (design 016 E5): the events of a command arrive as the answer of
 * its request. Pure – feed it the text as it comes, in pieces of any size.
 *
 * Only what the server sends: `event:` and `data:` lines, comments (`: ping`), frames ended by
 * an empty line. Line ends may be LF, CRLF or CR.
 */
export interface SseFrame {
  /** `message` when the frame names none. */
  event: string;
  data: string;
}

function parseFrame(block: string): SseFrame | null {
  let event = 'message';
  const data: string[] = [];
  for (const line of block.split('\n')) {
    // a comment (keep-alive) or an empty line
    if (line === '' || line.startsWith(':')) continue;
    const colon = line.indexOf(':');
    const field = colon < 0 ? line : line.slice(0, colon);
    let value = colon < 0 ? '' : line.slice(colon + 1);
    if (value.startsWith(' ')) value = value.slice(1);
    if (field === 'event') event = value;
    else if (field === 'data') data.push(value);
  }
  return data.length ? { event, data: data.join('\n') } : null;
}

export class SseParser {
  private rest = '';

  /** The frames completed by `text`; an unfinished frame waits for the next piece. */
  push(text: string): SseFrame[] {
    let all = this.rest + text;
    // a CR at the very end may be the first half of a CRLF
    let held = '';
    if (all.endsWith('\r')) {
      held = '\r';
      all = all.slice(0, -1);
    }
    const blocks = all.replace(/\r\n?/g, '\n').split('\n\n');
    this.rest = (blocks.pop() ?? '') + held;
    return blocks.map(parseFrame).filter((f): f is SseFrame => f !== null);
  }

  /**
   * The stream is over: a frame whose last line end was a lone CR is complete now; a frame that
   * never got its empty line is dropped.
   */
  end(): SseFrame[] {
    const blocks = this.rest.replace(/\r\n?/g, '\n').split('\n\n');
    this.rest = '';
    blocks.pop();
    return blocks.map(parseFrame).filter((f): f is SseFrame => f !== null);
  }
}
