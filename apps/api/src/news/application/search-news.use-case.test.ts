import { beforeEach, describe, expect, it } from 'vitest';
import { InMemoryArticleRepository } from '../infrastructure/persistence/in-memory-article.repository';
import { InMemoryArticleSearch } from '../infrastructure/persistence/in-memory-article-search';
import { anArticle } from '../news.fixture';
import { SearchNews } from './search-news.use-case';

const HOUR_MS = 3_600_000;

describe('SearchNews', () => {
  let articles: InMemoryArticleRepository;
  let searchNews: SearchNews;

  beforeEach(() => {
    articles = new InMemoryArticleRepository();
    searchNews = new SearchNews(new InMemoryArticleSearch(articles));
  });

  // Two of them are highlighted, which leaves 23 in the list.
  const givenTwentyFiveArticles = () =>
    articles.saveAll(
      Array.from({ length: 25 }, (_, index) =>
        anArticle({ title: `Nvidia ${index}`, excerpt: 'x'.repeat(index), publishedAt: new Date(index * HOUR_MS) }),
      ),
    );

  it('should return the highlights and the first articles', async () => {
    await givenTwentyFiveArticles();

    const page = await searchNews.execute({ query: 'nvidia', language: 'en', sort: 'relevance' });

    expect(page.total).toBe(25);
    expect(page.highlights).not.toBeNull();
    expect(page.articles).toHaveLength(20);
    expect(page.nextPosition?.offset).toBe(20);
  });

  it('should return the rest without highlights on the next page', async () => {
    await givenTwentyFiveArticles();
    const first = await searchNews.execute({ query: 'nvidia', language: 'en', sort: 'relevance' });

    const second = await searchNews.execute({
      query: 'nvidia',
      language: 'en',
      sort: 'relevance',
      position: first.nextPosition ?? undefined,
    });

    expect(second.highlights).toBeNull();
    expect(second.articles).toHaveLength(3);
    expect(second.nextPosition).toBeNull();
  });

  it('should keep the moment of the first search on every page', async () => {
    await givenTwentyFiveArticles();
    const asOf = new Date('2026-01-10T12:00:00.000Z');

    const page = await searchNews.execute({
      query: 'nvidia',
      language: 'en',
      sort: 'latest',
      position: { asOf, offset: 0 },
    });

    expect(page.nextPosition).toEqual({ asOf, offset: 20 });
  });

  it('should count the period back from the moment of the first search', async () => {
    const asOf = new Date('2026-01-10T12:00:00.000Z');
    await articles.saveAll([
      anArticle({ title: 'Nvidia inside', publishedAt: new Date(asOf.getTime() - 24 * HOUR_MS) }),
      anArticle({ title: 'Nvidia outside', publishedAt: new Date(asOf.getTime() - 24 * HOUR_MS - 1) }),
    ]);

    const page = await searchNews.execute({
      query: 'nvidia',
      language: 'en',
      sort: 'latest',
      since: '24h',
      position: { asOf, offset: 0 },
    });

    expect(page.articles.map(({ article }) => article.toSnapshot().title)).toEqual(['Nvidia inside']);
  });
});
