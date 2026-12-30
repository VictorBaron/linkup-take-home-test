import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { searchNewsResponseSchema, topStoryListSchema } from '@repo/contracts';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { configureApp } from '../../../configure-app';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { ArticleRepository } from '../../domain/article.repository';
import { ArticleSearch } from '../../domain/article-search';
import { CollectionRun } from '../../domain/collection-run';
import { CollectionRunRepository } from '../../domain/collection-run.repository';
import { TopStoryRepository } from '../../domain/top-story.repository';
import { anArticle } from '../../news.fixture';
import { InMemoryArticleRepository } from '../persistence/in-memory-article.repository';
import { InMemoryArticleSearch } from '../persistence/in-memory-article-search';
import { InMemoryCollectionRunRepository } from '../persistence/in-memory-collection-run.repository';
import { InMemoryTopStoryRepository } from '../persistence/in-memory-top-story.repository';
import { CollectionScheduler } from '../scheduling/collection.scheduler';

describe('News API', () => {
  let app: INestApplication;
  let articles: InMemoryArticleRepository;
  let runs: InMemoryCollectionRunRepository;
  let topStories: InMemoryTopStoryRepository;

  beforeEach(async () => {
    articles = new InMemoryArticleRepository();
    runs = new InMemoryCollectionRunRepository();
    topStories = new InMemoryTopStoryRepository();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(CollectionScheduler)
      .useValue({})
      .overrideProvider(ArticleRepository)
      .useValue(articles)
      .overrideProvider(ArticleSearch)
      .useValue(new InMemoryArticleSearch(articles))
      .overrideProvider(CollectionRunRepository)
      .useValue(runs)
      .overrideProvider(TopStoryRepository)
      .useValue(topStories)
      .compile();
    app = configureApp(module.createNestApplication({ logger: false }));
    await app.init();
  });

  afterEach(() => app.close());

  const get = (path: string) => request(app.getHttpServer()).get(path);

  describe('GET /v1/index-status', () => {
    it('should describe an index that was never filled', async () => {
      const response = await get('/v1/index-status');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({ isCollecting: false, articleCount: 0, sourceCount: 0, lastCollectedAt: null });
    });

    it('should describe the content of the index', async () => {
      const finishedAt = new Date('2026-01-01T10:05:00.000Z');
      await articles.saveAll([anArticle(), anArticle({ sourceId: 'rfi' })]);
      await runs.save(CollectionRun.finish({ startedAt: finishedAt, finishedAt, failedFeedCount: 0 }));

      const response = await get('/v1/index-status');

      expect(response.body).toEqual({
        isCollecting: false,
        articleCount: 2,
        sourceCount: 2,
        lastCollectedAt: '2026-01-01T10:05:00.000Z',
      });
    });

    it('should hide internal details when an unexpected error happens', async () => {
      articles.count = () => Promise.reject(new Error('connection string leaked'));

      const response = await get('/v1/index-status');

      expect(response.status).toBe(500);
      expect(response.body).toEqual({ code: 'internal_error', message: 'Internal server error' });
    });
  });

  describe('GET /v1/search', () => {
    const givenArticles = (count: number) =>
      articles.saveAll(Array.from({ length: count }, (_, index) => anArticle({ title: `Nvidia ${index}` })));

    it('should return articles with their source and matched words', async () => {
      await articles.saveAll([anArticle({ title: 'Nvidia rises', excerpt: 'Up.', sourceId: 'bbc' })]);

      const response = await get('/v1/search?q=nvidia');

      expect(response.status).toBe(200);
      const body = searchNewsResponseSchema.parse(response.body);
      expect(body).toMatchObject({ matchMode: 'all', total: 1, articles: [], nextCursor: null });
      expect(body.highlights?.mostRelevant).toMatchObject({
        title: 'Nvidia rises',
        source: { id: 'bbc', name: 'BBC' },
        publishedAt: '2026-01-01T10:00:00.000Z',
        titleSegments: [
          { text: 'Nvidia', isMatch: true },
          { text: ' rises', isMatch: false },
        ],
      });
    });

    it('should return every article once when following the cursor', async () => {
      await givenArticles(45);

      const ids: string[] = [];
      let cursor: string | null = '';
      while (cursor !== null) {
        const response = await get(`/v1/search?q=nvidia&sort=latest${cursor && `&cursor=${cursor}`}`);
        const page = searchNewsResponseSchema.parse(response.body);
        ids.push(...page.articles.map(({ id }) => id));
        cursor = page.nextCursor;
      }

      expect(ids).toHaveLength(45);
      expect(new Set(ids).size).toBe(45);
    });

    it('should apply the filters', async () => {
      await articles.saveAll([
        anArticle({ title: 'Nvidia', publishedAt: new Date() }),
        anArticle({ title: 'Nvidia', sourceId: 'rfi', language: 'fr', publishedAt: new Date() }),
        anArticle({ title: 'Nvidia', sourceId: 'rfi', language: 'fr' }),
      ]);

      const response = await get('/v1/search?q=nvidia&language=fr&source=rfi&since=7d');

      expect(response.body.total).toBe(1);
    });

    it('should search in English when no language is given', async () => {
      await articles.saveAll([
        anArticle({ title: 'Nvidia rises' }),
        anArticle({ title: 'Nvidia grimpe', language: 'fr' }),
      ]);

      const response = await get('/v1/search?q=nvidia');

      expect(response.body).toMatchObject({ total: 1, highlights: { latest: { title: 'Nvidia rises' } } });
    });

    const cursorFrom = (asOf: string): string => Buffer.from(JSON.stringify({ asOf, offset: 0 })).toString('base64url');
    const cursorWithOffset = (offset: number): string =>
      Buffer.from(JSON.stringify({ asOf: '2026-01-01T10:00:00.000Z', offset })).toString('base64url');

    it.each([
      { case: 'the query is missing', query: '', field: 'q' },
      { case: 'the query is blank', query: 'q=%20%20', field: 'q' },
      { case: 'the query is too long', query: `q=${'a'.repeat(201)}`, field: 'q' },
      { case: 'the query is repeated', query: 'q=a&q=b', field: 'q' },
      { case: 'the query has a NUL character', query: 'q=a%00b', field: 'q' },
      { case: 'the sort is unknown', query: 'q=a&sort=foo', field: 'sort' },
      { case: 'the language is unknown', query: 'q=a&language=de', field: 'language' },
      { case: 'the period is unknown', query: 'q=a&since=1y', field: 'since' },
      { case: 'the source has a NUL character', query: 'q=a&source=%00', field: 'source' },
      { case: 'the cursor is not one of ours', query: 'q=a&cursor=nope', field: 'cursor' },
      {
        case: 'the cursor has an impossible date',
        query: `q=a&cursor=${cursorFrom('0000-01-01T00:00:00Z')}`,
        field: 'cursor',
      },
      { case: 'the cursor goes backwards', query: `q=a&cursor=${cursorWithOffset(-1)}`, field: 'cursor' },
    ])('should answer 400 when $case', async ({ query, field }) => {
      const response = await get(`/v1/search?${query}`);

      expect(response.status).toBe(400);
      expect(response.body).toEqual({ code: 'invalid_request', message: expect.stringContaining(field) });
    });
  });

  describe('GET /v1/top-stories', () => {
    it('should return the stories with their source', async () => {
      await topStories.replaceAll([{ article: anArticle({ title: 'Nvidia rises' }), sourceCount: 5 }]);

      const response = await get('/v1/top-stories');

      expect(response.status).toBe(200);
      expect(topStoryListSchema.parse(response.body)).toMatchObject([
        { article: { title: 'Nvidia rises', source: { id: 'bbc', name: 'BBC' } }, sourceCount: 5 },
      ]);
    });

    it('should return the stories in the requested language', async () => {
      await topStories.replaceAll([
        { article: anArticle(), sourceCount: 5 },
        { article: anArticle({ title: 'Nvidia grimpe', language: 'fr' }), sourceCount: 2 },
      ]);

      const response = await get('/v1/top-stories?language=fr');

      expect(response.body).toHaveLength(1);
      expect(response.body[0].article.title).toBe('Nvidia grimpe');
    });

    it('should return no story before the first collection', async () => {
      const response = await get('/v1/top-stories');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([]);
    });
  });

  it.each([
    { query: '', count: 15, first: { id: 'abc', name: 'ABC News' } },
    { query: '?language=fr', count: 14, first: { id: '20-minutes', name: '20 Minutes' } },
  ])('should list by name the sources of one language when the query is "$query"', async ({ query, count, first }) => {
    const response = await get(`/v1/sources${query}`);

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(count);
    expect(response.body[0]).toEqual(first);
    expect(response.body).toContainEqual({ id: 'france24', name: 'France 24' });
  });

  it.each(['/v1/sources', '/v1/top-stories'])('should answer 400 on %s when the language is unknown', async (path) => {
    expect((await get(`${path}?language=de`)).status).toBe(400);
  });
});
