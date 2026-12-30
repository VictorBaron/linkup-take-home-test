import { describe, expect, it } from 'vitest';
import { aFeedItem } from '../news.fixture';
import { estimateMissingDates } from './publication-dates';

const NOON = new Date('2026-01-01T12:00:00.000Z');
const TEN = new Date('2026-01-01T10:00:00.000Z');
const YEAR_ZERO = new Date('0000-06-01T00:00:00.000Z');
const EPOCH = new Date(0);

const estimate = (dates: (Date | null)[]): (Date | null)[] =>
  estimateMissingDates(dates.map((publishedAt) => aFeedItem({ publishedAt }))).map(({ publishedAt }) => publishedAt);

describe('estimateMissingDates', () => {
  it('should keep the dates the feed gives', () => {
    expect(estimate([NOON, TEN])).toEqual([NOON, TEN]);
  });

  it.each([
    { case: 'missing', date: null },
    { case: 'in the year 0', date: YEAR_ZERO },
    { case: 'the zero of computer clocks', date: EPOCH },
  ])('should use the date of the next item when one is $case', ({ date }) => {
    expect(estimate([NOON, date, TEN])).toEqual([NOON, TEN, TEN]);
  });

  it('should look further when the next item has no date either', () => {
    expect(estimate([null, null, TEN])).toEqual([TEN, TEN, TEN]);
  });

  it('should use the date of the previous item when no dated item follows', () => {
    expect(estimate([NOON, TEN, null, null])).toEqual([NOON, TEN, TEN, TEN]);
  });

  it('should give no date when the feed has none', () => {
    expect(estimate([null, YEAR_ZERO])).toEqual([null, null]);
  });
});
