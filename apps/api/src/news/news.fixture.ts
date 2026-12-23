import { randomUUID } from 'node:crypto';
import { Article, type ArticleSnapshot } from './domain/article';
import type { FeedItem } from './domain/feed-reader';
import type { Feed } from './domain/source-catalogue';

export const anArticle = (overrides: Partial<ArticleSnapshot> = {}): Article => {
  const id = overrides.id ?? randomUUID();
  return Article.fromSnapshot({
    id,
    url: `https://www.bbc.com/news/${id}`,
    title: 'Nvidia unveils a new chip',
    excerpt: 'The company expects strong demand.',
    imageUrl: null,
    language: 'en',
    sourceId: 'bbc',
    publishedAt: new Date('2026-01-01T10:00:00.000Z'),
    collectedAt: new Date('2026-01-01T10:05:00.000Z'),
    ...overrides,
  });
};

export const aFeedItem = (overrides: Partial<FeedItem> = {}): FeedItem => ({
  url: 'https://www.bbc.com/news/1',
  title: 'Nvidia unveils a new chip',
  excerpt: 'The company expects strong demand.',
  imageUrl: null,
  publishedAt: new Date('2026-01-01T10:00:00.000Z'),
  ...overrides,
});

export const aFeed = (overrides: Partial<Feed> = {}): Feed => ({
  url: 'https://feeds.bbc.test/world.xml',
  sourceId: 'bbc',
  language: 'en',
  ...overrides,
});
