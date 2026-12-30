import { randomUUID } from 'node:crypto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../../../../test/database-urls';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { anArticle } from '../../news.fixture';
import { PrismaArticleRepository } from './prisma-article.repository';

const LONG_AGO = new Date(0);

describe('PrismaArticleRepository', () => {
  const prisma = new PrismaService({ databaseUrl: testDatabaseUrl() });
  const repository = new PrismaArticleRepository(prisma);

  beforeEach(async () => {
    await prisma.topStory.deleteMany();
    await prisma.article.deleteMany();
  });

  afterAll(() => prisma.$disconnect());

  const saved = async () => (await repository.findPublishedSince(LONG_AGO)).map((article) => article.toSnapshot());

  it('should return the articles as they were saved', async () => {
    const french = anArticle({ title: 'L’été « indien »', language: 'fr', imageUrl: 'https://img.test/1.jpg' });
    const english = anArticle({ publishedAt: new Date('2025-12-31T10:00:00.123Z') });

    await repository.saveAll([french, english]);

    expect(await saved()).toEqual([french.toSnapshot(), english.toSnapshot()]);
  });

  it('should update the content but keep the identity and dates when the url is known', async () => {
    const first = anArticle({ url: 'https://bbc.test/1' });
    await repository.saveAll([first]);

    const later = new Date('2026-02-01T10:00:00.000Z');
    const changes = { title: 'Updated', excerpt: 'New', imageUrl: 'https://img.test/2.jpg' };
    await repository.saveAll([
      anArticle({ url: 'https://bbc.test/1', publishedAt: later, collectedAt: later, ...changes }),
    ]);

    expect(await saved()).toEqual([{ ...first.toSnapshot(), ...changes }]);
  });

  it.each([
    { reason: 'its date is impossible', broken: { publishedAt: new Date('0000-06-01T00:00:00.000Z') } },
    { reason: 'its text is not valid', broken: { title: 'Half an emoji \ud83d' } },
    {
      reason: 'its url is too long',
      broken: { url: `https://a.test/${Array.from({ length: 500 }, () => randomUUID()).join('')}` },
    },
  ])('should save the other articles when one is refused because $reason', async ({ broken }) => {
    const valid = Array.from({ length: 5 }, (_, index) => anArticle({ title: `Valid ${index}` }));

    await repository.saveAll([...valid.slice(0, 2), anArticle(broken), ...valid.slice(2), anArticle(broken)]);

    const titles = (await saved()).map(({ title }) => title);
    expect(titles.toSorted()).toEqual(['Valid 0', 'Valid 1', 'Valid 2', 'Valid 3', 'Valid 4']);
  });

  it('should fail when the database cannot be reached', async () => {
    const unreachable = new PrismaService({ databaseUrl: 'postgresql://app:app@127.0.0.1:1/news' });

    await expect(new PrismaArticleRepository(unreachable).saveAll([anArticle(), anArticle()])).rejects.toThrow();
  });

  it('should accept an empty list', async () => {
    await repository.saveAll([]);

    expect(await saved()).toEqual([]);
  });

  it('should include an article published exactly at the limit', async () => {
    const limit = new Date('2026-01-01T10:00:00.000Z');
    await repository.saveAll([
      anArticle({ title: 'At the limit', publishedAt: limit }),
      anArticle({ title: 'Before', publishedAt: new Date(limit.getTime() - 1) }),
    ]);

    const found = await repository.findPublishedSince(limit);

    expect(found.map((article) => article.toSnapshot().title)).toEqual(['At the limit']);
  });

  it('should count articles and distinct sources', async () => {
    await repository.saveAll([anArticle(), anArticle(), anArticle({ sourceId: 'rfi' })]);

    expect(await repository.count()).toEqual({ articleCount: 3, sourceCount: 2 });
  });
});
