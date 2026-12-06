// @ts-expect-error – node built-in, available in the Vitest runner
import { readFileSync } from 'node:fs';
import { backendUnavailable, describeFsError, FsErrorCode, toFsError } from './fs-error';

describe('toFsError', () => {
  it('keeps a known FsError', () => {
    const e = { code: 'not_found', message: 'x', path: '/a' };
    expect(toFsError(e)).toEqual(e);
  });

  it('maps an unknown code to unknown', () => {
    expect(toFsError({ code: 'weird', message: 'x' }).code).toBe('unknown');
  });

  it('wraps thrown errors and strings', () => {
    expect(toFsError(new Error('boom'))).toEqual({ code: 'unknown', message: 'boom' });
    expect(toFsError('plain')).toEqual({ code: 'unknown', message: 'plain' });
  });
});

describe('describeFsError', () => {
  it('never shows the backend message', () => {
    const text = describeFsError({ code: 'io', message: 'secret /Users/x detail' });
    expect(text).not.toContain('secret');
  });
});

describe('the error codes of Rust', () => {
  /** `PascalCase` → `snake_case`, as serde does it for `FsErrorCode`. */
  const snake = (name: string) =>
    name.replace(/[A-Z]/g, (c, i) => (i ? '_' : '') + c.toLowerCase());

  it('are all known here and have a text of their own (error.rs ↔ fs-error.ts)', () => {
    const src: string = readFileSync('src-tauri/src/error.rs', 'utf8');
    const body = /pub enum FsErrorCode \{([\s\S]*?)\n\}/.exec(src)![1];
    const codes = [...body.matchAll(/^ {4}([A-Z][A-Za-z]+),/gm)].map((m) => snake(m[1]));
    expect(codes.length).toBeGreaterThan(20);
    expect(codes).toContain('outside_library');
    const fallback = describeFsError({ code: 'unknown', message: '' });
    for (const code of codes) {
      // known: `toFsError` keeps it …
      expect(toFsError({ code, message: 'x' }).code, code).toBe(code);
      // … and the UI has words for it
      expect(describeFsError({ code: code as FsErrorCode, message: 'x' }), code).not.toBe(fallback);
    }
  });

  it('"no backend" is said the same way everywhere', () => {
    expect(backendUnavailable()).toEqual({
      code: 'backend_unavailable',
      message: 'the backend does not answer',
    });
    expect(describeFsError(backendUnavailable('connection lost'))).toBe(
      'The backend does not answer.',
    );
  });
});
