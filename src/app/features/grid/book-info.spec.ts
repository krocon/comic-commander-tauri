import { book } from '../../../testing/fixtures';
import { bookInfo, numberValue, parseBookName } from './book-info';
import catalog from './book-info.cases.json';

interface Case {
  name: string;
  folder?: string | null;
  series: string | null;
  number?: string;
  volume?: number;
  title?: string;
  year?: number;
  fromFolder?: boolean;
}

describe('parseBookName (catalog, design 011)', () => {
  for (const c of catalog.cases as Case[]) {
    it(`${JSON.stringify(c.name)}${c.folder ? ` in ${c.folder}` : ''}`, () => {
      expect(parseBookName(c.name, c.folder ?? null)).toEqual({
        series: c.series,
        number: c.number ?? null,
        volume: c.volume ?? null,
        title: c.title ?? null,
        year: c.year ?? null,
        fromFolder: c.fromFolder ?? false,
      });
    });
  }

  it('stays fast on very long names without a closing bracket (review 011 #7)', () => {
    const t = performance.now();
    parseBookName('(2000 '.repeat(2000) + '.cbz', null);
    expect(performance.now() - t).toBeLessThan(200);
  });

  it('has a large catalog', () => {
    expect(catalog.cases.length).toBeGreaterThanOrEqual(60);
  });
});

describe('numberValue', () => {
  it('reads numbers', () => {
    expect(numberValue('01')).toBe(1);
    expect(numberValue('1.5')).toBe(1.5);
    expect(numberValue('45,5')).toBe(45.5);
    expect(numberValue('12a')).toBe(12);
    expect(numberValue('01-2024')).toBe(202401);
    expect(numberValue('2024-05')).toBe(202405);
    expect(numberValue('x')).toBeNull();
    expect(numberValue(null)).toBeNull();
  });
});

describe('bookInfo: ComicInfo field by field before the name (E5)', () => {
  it('uses the name without ComicInfo', () => {
    const i = bookInfo(book('a/Asterix 03 - Kleopatra (1968).cbz'));
    expect(i).toMatchObject({
      series: 'Asterix',
      seriesKey: 'asterix',
      seriesSource: 'name',
      number: '03',
      numberValue: 3,
      title: 'Kleopatra',
      year: 1968,
      writer: null,
    });
  });

  it('ComicInfo wins where it has a value', () => {
    const i = bookInfo(
      book('x/abc123.cbz', { meta: { series: 'Asterix', number: '2', writer: 'Goscinny' } }),
    );
    expect(i).toMatchObject({
      series: 'Asterix',
      seriesSource: 'comicinfo',
      number: '2',
      numberValue: 2,
      writer: 'Goscinny',
    });
    // the year only from the name
    const j = bookInfo(book('Saga 05 (2014).cbz', { meta: { title: 'Fünf' } }));
    expect(j).toMatchObject({ series: 'Saga', number: '05', title: 'Fünf', year: 2014 });
  });

  it('takes the folder when the name starts with the number', () => {
    const i = bookInfo(book('b/Bessy/005_Bessy_ _Im_Tal.cbr'));
    expect(i).toMatchObject({ series: 'Bessy', seriesSource: 'folder', number: '005' });
    expect(bookInfo(book('Watchmen.cbz')).seriesSource).toBe('name');
    expect(bookInfo(book('01.cbz')).seriesSource).toBeNull();
  });

  it('reads the folder where the name of a volume is only nearly the same (023 E9)', () => {
    const i = bookInfo(book('b/be/Benni Bärenstark/Bennie Bärenstark 04 - Der Zirkus.cbz'));
    expect(i).toMatchObject({
      series: 'Benni Bärenstark',
      seriesSource: 'folder',
      number: '04',
      title: 'Der Zirkus',
    });
    // another series in that folder stays what it is, and ComicInfo is always right
    expect(bookInfo(book('Batman/Batgirl 04.cbz')).series).toBe('Batgirl');
    const meta = { series: 'Bennie Bärenstark' };
    expect(bookInfo(book('Benni Bärenstark/1.cbz', { meta })).series).toBe('Bennie Bärenstark');
    // written otherwise, but the same: nothing to correct
    expect(bookInfo(book('Betty und Dodge/Betty & Dodge 01.cbz')).series).toBe('Betty & Dodge');
  });

  it('is computed once per book object', () => {
    const b = book('Saga 1.cbz');
    expect(bookInfo(b)).toBe(bookInfo(b));
  });
});
