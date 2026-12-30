import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../../../../test/database-urls';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { anArticle } from '../../news.fixture';
import { PrismaArticleRepository } from './prisma-article.repository';
import { PrismaTopStoryRepository } from './prisma-top-story.repository';

describe('PrismaTopStoryRepository', () => {
  const prisma = new PrismaService({ databaseUrl: testDatabaseUrl() });
  const articles = new PrismaArticleRepository(prisma);
  const repository = new PrismaTopStoryRepository(prisma);

  beforeEach(async () => {
    await prisma.topStory.deleteMany();
    await prisma.article.deleteMany();
  });

  afterAll(() => prisma.$disconnect());

  const savedStories = async () =>
    (await repository.findByLanguage('en')).map(({ article, sourceCount }) => [article.toSnapshot(), sourceCount]);

  it('should return the stories in the order they were ranked', async () => {
    const [first, second] = [anArticle(), anArticle()];
    await articles.saveAll([second, first]);

    await repository.replaceAll([
      { article: first, sourceCount: 5 },
      { article: second, sourceCount: 2 },
    ]);

    expect(await savedStories()).toEqual([
      [first.toSnapshot(), 5],
      [second.toSnapshot(), 2],
    ]);
  });

  it('should drop the previous stories when they are replaced', async () => {
    const [kept, dropped] = [anArticle(), anArticle()];
    await articles.saveAll([kept, dropped]);
    await repository.replaceAll([
      { article: dropped, sourceCount: 5 },
      { article: kept, sourceCount: 2 },
    ]);

    await repository.replaceAll([{ article: kept, sourceCount: 3 }]);

    expect(await savedStories()).toEqual([[kept.toSnapshot(), 3]]);
  });

  it('should be empty when the last day has no news', async () => {
    const article = anArticle();
    await articles.saveAll([article]);
    await repository.replaceAll([{ article, sourceCount: 1 }]);

    await repository.replaceAll([]);

    expect(await repository.findByLanguage('en')).toEqual([]);
  });

  it('should only return the stories in the given language', async () => {
    const [english, french] = [anArticle(), anArticle({ language: 'fr' })];
    await articles.saveAll([english, french]);

    await repository.replaceAll([
      { article: english, sourceCount: 5 },
      { article: french, sourceCount: 2 },
    ]);

    const [story, ...others] = await repository.findByLanguage('fr');
    expect(story?.article.toSnapshot()).toEqual(french.toSnapshot());
    expect(others).toEqual([]);
  });
});
