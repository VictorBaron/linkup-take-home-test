import { describe, expect, it } from 'vitest';
import { aFeed, aFeedItem } from '../news.fixture';
import { Article } from './article';
import type { FeedItem } from './feed-reader';

const COLLECTED_AT = new Date('2026-01-01T12:00:00.000Z');

const collect = (item: Partial<FeedItem>) =>
  Article.collect({ item: aFeedItem(item), feed: aFeed(), collectedAt: COLLECTED_AT })?.toSnapshot() ?? null;

describe('Article', () => {
  it('should keep what the feed says and where it comes from', () => {
    const article = collect({ title: 'Title', excerpt: 'Excerpt', imageUrl: 'https://img.test/a.jpg?width=700' });

    expect(article).toMatchObject({
      title: 'Title',
      excerpt: 'Excerpt',
      imageUrl: 'https://img.test/a.jpg?width=700',
      sourceId: 'bbc',
      language: 'en',
      publishedAt: new Date('2026-01-01T10:00:00.000Z'),
      collectedAt: COLLECTED_AT,
    });
  });

  it('should remove tracking when the url has some', () => {
    const url = 'https://WWW.bbc.com/a?id=1&utm_source=x&at_medium=RSS&maca=y&traffic_source=z#top';

    expect(collect({ url })?.url).toBe('https://www.bbc.com/a?id=1');
  });

  it.each(['javascript:alert(1)', 'ftp://a.b/c', 'nope'])('should be refused when the url is %s', (url) => {
    expect(collect({ url })).toBeNull();
  });

  it('should be refused when the title is blank', () => {
    expect(collect({ title: '  ' })).toBeNull();
  });

  it('should drop the image when its url is not http', () => {
    expect(collect({ imageUrl: 'data:image/png;base64,x' })).toMatchObject({ imageUrl: null });
  });

  it('should cut the excerpt between words when it is too long', () => {
    const excerpt = collect({ excerpt: 'word '.repeat(100) })?.excerpt ?? '';

    expect(excerpt.length).toBeLessThanOrEqual(300);
    expect(excerpt).toMatch(/word…$/);
  });

  it('should drop half of an emoji, in the text or where the excerpt is cut', () => {
    const article = collect({ title: 'Chips \ud83d rise', excerpt: `${'x'.repeat(298)}😀😀` });

    expect(article?.title).toBe('Chips  rise');
    expect(article?.excerpt).not.toMatch(/\p{Cs}/u);
  });

  it.each([
    { case: 'missing', publishedAt: null },
    { case: 'in the future', publishedAt: new Date('2026-01-02T00:00:00.000Z') },
  ])('should use the collection date when the publication date is $case', ({ publishedAt }) => {
    expect(collect({ publishedAt })?.publishedAt).toEqual(COLLECTED_AT);
  });

  it('should clean control and private-use characters', () => {
    expect(collect({ title: 'A\u0000B\uE000C\nD' })?.title).toBe('ABC D');
  });
});
