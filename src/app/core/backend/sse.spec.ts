import { SseFrame, SseParser } from './sse';

/** Feeds `text` in pieces of `size` characters. */
function parse(text: string, size: number): SseFrame[] {
  const parser = new SseParser();
  const frames: SseFrame[] = [];
  for (let i = 0; i < text.length; i += size) frames.push(...parser.push(text.slice(i, i + size)));
  frames.push(...parser.end());
  return frames;
}

describe('SseParser', () => {
  const stream =
    'event: result\ndata: {"token":"t"}\n\n' +
    ': ping\n\n' +
    'event: message\ndata: {"kind":"dims","pages":[]}\n\n' +
    'event: message\ndata: {"kind":"done"}\n\n' +
    'event: end\ndata: {}\n\n';
  const frames: SseFrame[] = [
    { event: 'result', data: '{"token":"t"}' },
    { event: 'message', data: '{"kind":"dims","pages":[]}' },
    { event: 'message', data: '{"kind":"done"}' },
    { event: 'end', data: '{}' },
  ];

  it('finds the frames whatever the size of the pieces', () => {
    for (const size of [1, 2, 3, 5, 17, 10_000]) {
      expect(parse(stream, size), `pieces of ${size}`).toEqual(frames);
    }
  });

  it('leaves out comments (keep-alive) and waits for an unfinished frame', () => {
    const parser = new SseParser();
    expect(parser.push(': ping\n\n')).toEqual([]);
    expect(parser.push('event: message\ndata: {"a":')).toEqual([]);
    expect(parser.push('1}\n')).toEqual([]);
    expect(parser.push('\nevent: end')).toEqual([{ event: 'message', data: '{"a":1}' }]);
    expect(parser.push('\ndata: {}\n\n')).toEqual([{ event: 'end', data: '{}' }]);
    // what never got its empty line is no frame, also not at the end
    expect(parser.push('event: message\ndata: {"half":')).toEqual([]);
    expect(parser.end()).toEqual([]);
    expect(parser.end()).toEqual([]);
  });

  it('takes CRLF and CR as line ends – also when a piece ends between CR and LF', () => {
    const crlf = stream.replace(/\n/g, '\r\n');
    for (const size of [1, 2, 3, 7]) expect(parse(crlf, size), `CRLF ${size}`).toEqual(frames);
    expect(parse(stream.replace(/\n/g, '\r'), 4)).toEqual(frames);
  });

  it('reads fields as the standard says', () => {
    const parser = new SseParser();
    expect(
      parser.push(
        // no event name, no space after the colon, two data lines, an unknown field
        'data:first\ndata: second\nid: 7\nretry: 5\n\n' +
          // a frame without data is none
          'event: lonely\n\n' +
          'data\n\n',
      ),
    ).toEqual([
      { event: 'message', data: 'first\nsecond' },
      { event: 'message', data: '' },
    ]);
  });
});
