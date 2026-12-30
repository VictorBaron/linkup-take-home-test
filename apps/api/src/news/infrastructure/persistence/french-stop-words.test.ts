import { describe, expect, it } from 'vitest';
import { removeFrenchStopWords } from './french-stop-words';

const wordsLeftIn = (query: string): string[] => removeFrenchStopWords(query).split(/\s+/).filter(Boolean);

describe('removeFrenchStopWords', () => {
  it.each([
    { query: 'retraite à 64 ans', expected: ['retraite', '64', 'ans'] },
    { query: 'retraite a 64 ans', expected: ['retraite', '64', 'ans'] },
    { query: 'RETRAITE À 64 ANS', expected: ['RETRAITE', '64', 'ANS'] },
    { query: 'retraite, à 64 ans ?', expected: ['retraite,', '64', 'ans', '?'] },
  ])('should drop common words, with or without their accents, from "$query"', ({ query, expected }) => {
    expect(wordsLeftIn(query)).toEqual(expected);
  });

  it.each(['été', 'avions', 'sommes', 'aura'])('should keep "%s" because it is also a noun', (word) => {
    expect(wordsLeftIn(word)).toEqual([word]);
  });

  it.each(["l'été", 'l’été'])('should keep the noun after an elision in %s', (query) => {
    expect(removeFrenchStopWords(query)).toMatch(/^\W*été$/);
  });

  it.each(['Notre-Dame', '"prix à la pompe"', '"prix à la', 'nvidia -la', "nvidia -l'été"])(
    'should leave %s as it is',
    (query) => {
      expect(removeFrenchStopWords(query)).toBe(query);
    },
  );

  it('should leave nothing when every word is common', () => {
    expect(wordsLeftIn('à la')).toEqual([]);
  });
});
