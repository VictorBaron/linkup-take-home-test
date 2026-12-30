/*
 * The French stop words of Snowball, as shipped in Apache Lucene. Unlike the list built into PostgreSQL, it leaves out
 * the words that are also nouns, such as "avions" (planes) or "été" (summer).
 *
 * https://github.com/apache/lucene/blob/main/lucene/analysis/common/src/resources/org/apache/lucene/analysis/snowball/french_stop.txt
 * Copyright (c) 2001, Dr Martin Porter, Copyright (c) 2002, Richard Boulton. All rights reserved.
 * BSD License: https://snowballstem.org/license.html
 */
const FRENCH_STOP_WORDS = `
  au aux avec ce ces dans de des du elle en et eux il je la le leur lui ma mais me même mes moi mon ne nos
  notre nous on ou par pas pour qu que qui sa se ses sur ta te tes toi ton tu un une vos votre vous c d j l à
  m n s t y étée étées étant suis es êtes sont serai seras sera serons serez seront serais serait serions
  seriez seraient étais était étions étiez étaient fus fut fûmes fûtes furent sois soit soyons soyez soient
  fusse fusses fussions fussiez fussent ayant eu eue eues eus ai avons avez ont aurai aurons aurez auront
  aurais aurait aurions auriez auraient avais avait aviez avaient eut eûmes eûtes eurent aie aies ait ayons
  ayez aient eusse eusses eût eussions eussiez eussent ceci cela celà cet cette ici ils les leurs quel quels
  quelle quelles sans soi
`;

const withoutAccents = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '');

const toComparable = (word: string): string => withoutAccents(word).toLowerCase();

const stopWords = new Set(FRENCH_STOP_WORDS.trim().split(/\s+/).map(toComparable));

const QUOTED_OR_WORD = /"[^"]*(?:"|$)|[^\s"'’]+/gu;
const SURROUNDING_PUNCTUATION = /^[^\p{L}\p{N}-]+|[^\p{L}\p{N}]+$/gu;

const isStopWord = (word: string): boolean => stopWords.has(toComparable(word.replace(SURROUNDING_PUNCTUATION, '')));

/** Quoted phrases, excluded words ("-la") and compound words ("Notre-Dame") are left whole. */
export const removeFrenchStopWords = (query: string): string =>
  query.replace(QUOTED_OR_WORD, (part) => (isStopWord(part) ? ' ' : part));
