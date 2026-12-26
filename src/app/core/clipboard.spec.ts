import { canCopy, copyText } from './clipboard';

describe('clipboard (design 018 C.4)', () => {
  const secure = (value: boolean) =>
    Object.defineProperty(window, 'isSecureContext', { value, configurable: true });
  const clipboard = (value: unknown) =>
    Object.defineProperty(navigator, 'clipboard', { value, configurable: true });

  afterEach(() => {
    Reflect.deleteProperty(window, 'isSecureContext');
    Reflect.deleteProperty(navigator, 'clipboard');
  });

  it('is there in a secure context only', async () => {
    const written: string[] = [];
    clipboard({ writeText: (s: string) => (written.push(s), Promise.resolve()) });
    secure(false);
    expect(canCopy()).toBe(false);
    expect(await copyText('a')).toBe(false);
    secure(true);
    expect(await copyText('b')).toBe(true);
    expect(written).toEqual(['b']);
    clipboard(undefined);
    expect(await copyText('c')).toBe(false);
  });

  it('a refusal is no success', async () => {
    secure(true);
    clipboard({ writeText: () => Promise.reject(new Error('denied')) });
    expect(await copyText('a')).toBe(false);
  });
});
