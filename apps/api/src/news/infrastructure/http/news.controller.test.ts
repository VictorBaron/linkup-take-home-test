import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../../../app.module';
import { configureApp } from '../../../configure-app';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { ArticleRepository } from '../../domain/article.repository';
import { CollectionRun } from '../../domain/collection-run';
import { CollectionRunRepository } from '../../domain/collection-run.repository';
import { anArticle } from '../../news.fixture';
import { InMemoryArticleRepository } from '../persistence/in-memory-article.repository';
import { InMemoryCollectionRunRepository } from '../persistence/in-memory-collection-run.repository';
import { CollectionScheduler } from '../scheduling/collection.scheduler';

describe('News API', () => {
  let app: INestApplication;
  let articles: InMemoryArticleRepository;
  let runs: InMemoryCollectionRunRepository;

  beforeEach(async () => {
    articles = new InMemoryArticleRepository();
    runs = new InMemoryCollectionRunRepository();
    const module = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(CollectionScheduler)
      .useValue({})
      .overrideProvider(ArticleRepository)
      .useValue(articles)
      .overrideProvider(CollectionRunRepository)
      .useValue(runs)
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

  it('should list the sources by name', async () => {
    const response = await get('/v1/sources');

    expect(response.status).toBe(200);
    expect(response.body).toHaveLength(28);
    expect(response.body[0]).toEqual({ id: '20-minutes', name: '20 Minutes' });
  });
});
