import { book } from '../../../testing/fixtures';
import { filterKey } from '../category/book-order';
import { bookInfo } from './book-info';
import {
  hasFieldTerms,
  hasPhrases,
  isEmptyFilter,
  matchesFilter,
  parseFilter,
  searchKey,
  seriesFilter,
  wordKey,
} from './filter-logic';
import catalog from './filter-logic.cases.json';

const key = searchKey;

describe('filter-logic (catalog of the template + Unicode)', () => {
  for (const c of catalog.cases) {
    it(`"${c.filter}"`, () => {
      const f = parseFilter(c.filter);
      const hits = catalog.files.filter((p) => matchesFilter(key(p), f));
      if ('list' in c) expect(hits).toEqual(c.list);
      else expect(hits.length).toBe(c.count);
    });
  }

  it('knows an empty filter', () => {
    expect(isEmptyFilter(parseFilter(' + - '))).toBe(true);
    expect(isEmptyFilter(parseFilter('-x'))).toBe(false);
  });

  it('a field term with an empty filter is not empty', () => {
    expect(isEmptyFilter(parseFilter('year:1990'))).toBe(false);
    expect(hasFieldTerms(parseFilter('series:a'))).toBe(true);
    expect(hasFieldTerms(parseFilter('a +b -c'))).toBe(false);
  });
});

describe('filter-logic: umlauts and their spelling are the same', () => {
  const files = [
    'g/go/Die Goettin/[GER]_Die_Goettin_01.cbr',
    'g/go/Die Göttin 02.cbz',
    'g/go/Die Go\u0308ttin 03.cbz',
    's/st/Straße 1.cbz',
    's/st/Strasse 2.cbz',
    'g/go/Gottfried 01.cbz',
  ];
  const hits = (filter: string) => {
    const f = parseFilter(filter);
    return files.filter((p) => matchesFilter(key(p), f, undefined, () => wordKey(key(p)))).length;
  };

  it.each([
    ['göttin', 3],
    ['goettin', 3],
    ['GÖTTIN', 3],
    ['go\u0308ttin', 3],
    ['+göttin -"die göttin 02"', 2],
    ['"die göttin"', 3],
    ['"die goettin"', 3],
    ['straße', 2],
    ['strasse', 2],
    ['gott', 1],
  ])('%s → %i', (filter, count) => expect(hits(filter)).toBe(count));

  it('fields, too', () => {
    const b = book('x/1.cbz', { meta: { series: 'Die Göttin', writer: 'Jürgen Groß' } });
    for (const f of ['series:goettin', 'series:göttin', 'writer:juergen', 'writer:gross']) {
      expect(
        matchesFilter(filterKey(b), parseFilter(f), () => bookInfo(b)),
        f,
      ).toBe(true);
    }
  });
});

describe('filter-logic: the filter „Filter series“ writes', () => {
  const words = (...paths: string[]) => paths.map((p) => wordKey(key(p)));

  it('is the name as a phrase, readable as it is', () => {
    expect(
      seriesFilter('Die Göttin', words('g/Die Goettin/[GER]_Die_Goettin_01.cbr', 'g/Die Göttin 2')),
    ).toBe('"Die Göttin"');
    expect(seriesFilter('Saga', words('s/Saga/001.cbz'))).toBe('"Saga"');
    expect(seriesFilter("L'Incal noir", words("L'Incal noir 1.cbz"))).toBe('"L\'Incal noir"');
  });

  it('is the field when a path does not say the name', () => {
    expect(seriesFilter('Asterix', words('a/Asterix 1.cbz', 'x/abc.cbz'))).toBe('series:"Asterix"');
    expect(seriesFilter('🦸', words('🦸 1.cbz'))).toBe('series:"🦸"');
    expect(seriesFilter('Der "Held"', words('x.cbz'))).toBe('series:"Der Held"');
  });
});

describe('filter-logic: field terms (design 011 E8)', () => {
  const library = [
    book('a/Asterix 01 - Der Gallier (1961).cbz'),
    book('a/Asterix 02 - Die goldene Sichel (1962).cbz'),
    book('a/Asterix Classics 03.cbz'),
    book('x/abc123.cbz', {
      meta: {
        series: 'Asterix',
        number: '4',
        year: 1963,
        writer: 'René Goscinny',
        publisher: 'Ehapa',
      },
    }),
    book('i/Im roten Bereich 01 - Carrera (Salleck 2015).cbz'),
    book('i/Im_roten_Bereich_02_(2016).cbz'),
    book('s/series:x 01.cbz'),
    book('h/Hägar 01 (1973).cbz'),
  ];
  const hits = (filter: string) => {
    const f = parseFilter(filter);
    return library
      .filter((b) => matchesFilter(filterKey(b), f, () => bookInfo(b)))
      .map((b) => b.name);
  };

  it.each([
    ['series:asterix', 4],
    ['series:"asterix classics"', 1],
    ['series:"im roten bereich"', 2],
    ['series:im_roten', 2],
    // still typing, and without blanks
    ['series:"im r"', 2],
    ['series:imRoten', 2],
    ['+series:asterix -series:classics', 3],
    ['series:hägar', 1],
    ['series:Ha\u0308gar', 1],
    ['year:1962', 1],
    ['year:1961-1963', 3],
    ['year:1963-1961', 3],
    ['+year:2015-2016 +series:bereich', 2],
    ['-year:1900-1999', 4],
    ['writer:gosc', 1],
    ['publisher:EHAPA', 1],
    ['series:asterix hägar', 5],
    ['series:nope carrera', 1],
    ['+gallier series:asterix', 1],
  ])('%s → %i', (filter, count) => {
    expect(hits(filter)).toHaveLength(count);
  });

  it('unknown fields, empty values and no years stay plain words (compatible)', () => {
    expect(hits('series:zzz')).toEqual([]); // a field, no such series
    expect(hits('series:""')).toEqual([]); // empty quotes: a word not in any path
    expect(hits('+series:')).toEqual(['series:x 01.cbz']); // empty value: a word
    expect(hits('foo:bar')).toEqual([]);
    expect(hits('year:abc')).toEqual([]);
    expect(parseFilter('year:19').musts).toEqual([]);
    expect(parseFilter('year:19').ors).toEqual(['year:19']);
    expect(parseFilter('http://x').ors).toEqual(['http://x']);
  });

  it('a quote that is not closed takes the rest', () => {
    expect(parseFilter('series:"im roten').orFields[0].text).toBe('imroten');
  });

  it('without field values a field term never matches', () => {
    expect(matchesFilter('a', parseFilter('series:a'))).toBe(false);
    expect(matchesFilter('a', parseFilter('-series:a'))).toBe(true);
  });
});

describe('filter-logic: phrases in quotes (design 019)', () => {
  for (const c of catalog.phrases) {
    it(c.filter, () => {
      const f = parseFilter(c.filter);
      const hits = catalog.phraseFiles.filter((p) =>
        matchesFilter(key(p), f, undefined, () => wordKey(key(p))),
      );
      expect(hits).toEqual(c.list);
    });
  }

  it('keeps phrases apart from words and fields', () => {
    const f = parseFilter(`+'der planet' -"band 2" 'x y asterix`);
    expect(f.mustPhrases).toEqual([' der planet ']);
    expect(f.notPhrases).toEqual([' band 2 ']);
    expect(f.orPhrases).toEqual([' x y asterix']);
    expect([...f.ors, ...f.musts, ...f.nots]).toEqual([]);
    expect(hasPhrases(f) && !isEmptyFilter(f) && !hasFieldTerms(f)).toBe(true);
    expect(isEmptyFilter(parseFilter(`'' -"" '`))).toBe(true);
  });

  it('asks for the words only when a phrase is there, and never matches without them', () => {
    const words = vi.fn(() => ' a ');
    expect(matchesFilter('a', parseFilter('+a -b'), undefined, words)).toBe(true);
    expect(words).not.toHaveBeenCalled();
    expect(matchesFilter('a', parseFilter(`'a'`))).toBe(false);
  });

  it('typing only narrows the hits', () => {
    const text = `'der planet ohne titel`;
    let last = catalog.phraseFiles.length;
    for (let n = 1; n <= text.length; n++) {
      const f = parseFilter(text.slice(0, n));
      const hits = catalog.phraseFiles.filter((p) =>
        matchesFilter(key(p), f, undefined, () => wordKey(key(p))),
      ).length;
      expect(hits, text.slice(0, n)).toBeLessThanOrEqual(last);
      expect(hits, text.slice(0, n)).toBeGreaterThan(0);
      last = hits;
    }
  });

  it('values of fields take both kinds of quotes', () => {
    const field = (t: string) => parseFilter(t).orFields.map((x) => x.text);
    for (const q of [`"im roten"`, `'im roten'`, `„im roten“`, `’im roten’`, `'im roten`]) {
      expect(field(`series:${q}`), q).toEqual(['imroten']);
    }
    const mixed = parseFilter(`+series:'l'incal noir' -'band 2' year:'1990-1999'`);
    expect(mixed.mustFields[0].text).toBe('lincalnoir');
    expect(mixed.notPhrases).toEqual([' band 2 ']);
    expect(mixed.orFields[0]).toMatchObject({ field: 'year', from: 1990, to: 1999 });
    // as before: the next straight quote ends it, others belong to the name
    expect(field('series:"der „held“ x"')).toEqual(['derheldx']);
    expect(parseFilter('series:"a"b')).toMatchObject({ orFields: [{ text: 'a' }], ors: ['b'] });
  });
});
