import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { testDatabaseUrl } from '../../../../test/database-urls';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import type { Article, ArticleSnapshot } from '../../domain/article';
import type { FoundArticle, SearchCriteria, SearchResult } from '../../domain/article-search';
import { anArticle } from '../../news.fixture';
import { PostgresArticleSearch } from './postgres-article-search';
import { PrismaArticleRepository } from './prisma-article.repository';

const NOW = new Date('2026-01-10T12:00:00.000Z');

const hoursAgo = (hours: number): Date => new Date(NOW.getTime() - hours * 3_600_000);

const titleOf = ({ article }: FoundArticle): string => article.toSnapshot().title;
const idOf = ({ article }: FoundArticle): string => article.toSnapshot().id;

const allTitles = ({ highlights, articles }: SearchResult): string[] => [
  ...new Set([...(highlights ? [highlights.mostRelevant, highlights.latest] : []), ...articles].map(titleOf)),
];

describe('PostgresArticleSearch', () => {
  const prisma = new PrismaService({ databaseUrl: testDatabaseUrl() });
  const repository = new PrismaArticleRepository(prisma);
  const articleSearch = new PostgresArticleSearch(prisma);

  beforeEach(async () => {
    await prisma.topStory.deleteMany();
    await prisma.article.deleteMany();
  });

  afterAll(() => prisma.$disconnect());

  const given = (...articles: Partial<ArticleSnapshot>[]): Promise<void> =>
    repository.saveAll(
      articles.map(
        (article): Article =>
          anArticle({ excerpt: 'Nothing else.', publishedAt: hoursAgo(1), collectedAt: hoursAgo(0), ...article }),
      ),
    );

  const search = (criteria: Partial<SearchCriteria>): Promise<SearchResult> =>
    articleSearch.search({
      query: 'nvidia',
      language: 'en',
      sort: 'relevance',
      asOf: NOW,
      offset: 0,
      limit: 20,
      ...criteria,
    });

  describe('matching', () => {
    it('should ignore accents and plurals in French', async () => {
      await given({ title: 'La reforme de la retraite revient', language: 'fr' });

      expect(allTitles(await search({ query: 'réformes retraites', language: 'fr' }))).toEqual([
        'La reforme de la retraite revient',
      ]);
    });

    it.each([
      { language: 'en' as const, expected: 'Macron meets Trump' },
      { language: 'fr' as const, expected: 'Macron rencontre Trump' },
    ])('should only find articles in the chosen language when it is $language', async ({ language, expected }) => {
      await given({ title: 'Macron meets Trump' }, { title: 'Macron rencontre Trump', language: 'fr' });

      expect(allTitles(await search({ query: 'macron', language }))).toEqual([expected]);
    });

    it.each(['AI police', 'EU police'])(
      'should require both words of %s when one of them is too common in the other language',
      async (query) => {
        await given({ title: 'La police recherche un suspect', language: 'fr' }, { title: 'Police find a suspect' });

        expect(await search({ query })).toMatchObject({ matchMode: 'any', highlights: null });
      },
    );

    it.each([
      { query: 'retraite à 64 ans', title: 'Retraite : 64 ans, un âge contesté' },
      { query: 'retraite a 64 ans', title: 'Retraite : 64 ans, un âge contesté' },
      { query: 'avions', title: 'Les avions restent au sol' },
      { query: 'avion', title: 'Les avions restent au sol' },
      { query: "canicule de l'été", title: 'Canicule : un été sans fin' },
      { query: 'incendie Notre-Dame', title: 'Notre-Dame, sept ans après un incendie' },
    ])('should require every word but the common ones in the French query "$query"', async ({ query, title }) => {
      await given({ title, language: 'fr' }, { title: 'Il a été blessé à la main', language: 'fr' });

      const result = await search({ query, language: 'fr' });

      expect(result.matchMode).toBe('all');
      expect(allTitles(result)).toEqual([title]);
    });

    it('should count common words inside quotes', async () => {
      await given(
        { title: 'Le prix à la pompe grimpe', language: 'fr' },
        { title: 'Le prix de la pompe grimpe', language: 'fr' },
      );

      expect(allTitles(await search({ query: '"prix à la pompe"', language: 'fr' }))).toEqual([
        'Le prix à la pompe grimpe',
      ]);
    });

    it('should return nothing when every French word is common', async () => {
      await given({ title: 'Il est à la maison', language: 'fr' });

      expect((await search({ query: 'à la', language: 'fr' })).total).toBe(0);
    });

    it('should accept some words when no article has them all', async () => {
      await given({ title: 'Nvidia rises' });

      const result = await search({ query: 'nvidia zebra' });

      expect(result).toMatchObject({ matchMode: 'any', total: 1 });
    });

    it('should list the articles without highlights when they only have some words', async () => {
      await given({ title: 'Nvidia rises' }, { title: 'Nvidia falls' });

      const result = await search({ query: 'nvidia zebra' });

      expect(result.highlights).toBeNull();
      expect(result.total).toBe(2);
      expect(result.articles.map(titleOf).toSorted()).toEqual(['Nvidia falls', 'Nvidia rises']);
    });

    it('should require every word when an article has them all', async () => {
      await given({ title: 'Nvidia rises' }, { title: 'Nvidia meets a zebra' });

      const result = await search({ query: 'nvidia zebra' });

      expect(result).toMatchObject({ matchMode: 'all', total: 1 });
    });

    it('should not accept some words when the query excludes one', async () => {
      await given({ title: 'Nvidia chips' });

      expect(await search({ query: 'nvidia -chips' })).toMatchObject({ matchMode: 'all', total: 0, highlights: null });
    });

    it.each(['-chips', '-chips -amd', 'nvidia or -chips'])(
      'should return nothing when the query %s asks for everything except a word',
      async (query) => {
        await given({ title: 'Nvidia rises' });

        expect((await search({ query })).total).toBe(0);
      },
    );

    it.each(['the', '???', '"zebra crossing', ':*&|!()', "'; DROP TABLE articles; --"])(
      'should return nothing without failing when the query is %s',
      async (query) => {
        await given({ title: 'Nvidia rises' }, { title: 'The Wire a 20 ans', language: 'fr' });

        expect(await search({ query })).toEqual({
          matchMode: 'all',
          total: 0,
          hasMore: false,
          highlights: null,
          articles: [],
        });
      },
    );
  });

  describe('relevance', () => {
    const rankedTitles = async (): Promise<string[]> => {
      // Two fillers take the highlights, so that the list shows the ranking of the others.
      await given(
        { title: 'Nvidia nvidia nvidia nvidia', publishedAt: hoursAgo(2_000) },
        { title: 'Nvidia now', publishedAt: hoursAgo(0) },
      );
      return (await search({})).articles.map(titleOf);
    };

    it('should prefer a match in the title when the dates are equal', async () => {
      await given({ title: 'Congress votes', excerpt: 'About Nvidia.' }, { title: 'Nvidia votes' });

      expect(await rankedTitles()).toEqual(['Nvidia votes', 'Congress votes']);
    });

    it('should prefer the newer article when relevance is equal', async () => {
      await given(
        { title: 'Nvidia old', publishedAt: hoursAgo(96) },
        { title: 'Nvidia new', publishedAt: hoursAgo(1) },
      );

      expect(await rankedTitles()).toEqual(['Nvidia new', 'Nvidia old']);
    });

    it('should prefer the older article when it is clearly more relevant', async () => {
      await given(
        { title: 'Congress votes', excerpt: 'About Nvidia.', publishedAt: hoursAgo(1) },
        { title: 'Nvidia old', publishedAt: hoursAgo(96) },
      );

      expect(await rankedTitles()).toEqual(['Nvidia old', 'Congress votes']);
    });
  });

  it('should still find an article that is many years old', async () => {
    await given({ title: 'Nvidia is founded', publishedAt: new Date('1993-04-05T00:00:00.000Z') });

    expect(allTitles(await search({}))).toEqual(['Nvidia is founded']);
  });

  describe('highlights', () => {
    const givenOneOfEach = () =>
      given(
        { title: 'Nvidia chips: why Nvidia wins', publishedAt: hoursAgo(90) },
        { title: 'Nvidia rises', publishedAt: hoursAgo(5) },
        { title: 'Nvidia falls', publishedAt: hoursAgo(8) },
        { title: 'Congress votes', excerpt: 'A passing mention of Nvidia.', publishedAt: hoursAgo(1) },
      );

    it('should pick the best text match and the latest solid match', async () => {
      await givenOneOfEach();

      const { highlights } = await search({});

      expect(highlights && titleOf(highlights.mostRelevant)).toBe('Nvidia chips: why Nvidia wins');
      expect(highlights && titleOf(highlights.latest)).toBe('Nvidia rises');
    });

    it('should count the highlights without repeating them in the list', async () => {
      await givenOneOfEach();

      const result = await search({});

      expect(result.total).toBe(4);
      expect(result.articles.map(titleOf)).toEqual(['Nvidia falls', 'Congress votes']);
    });

    it('should pick the same article twice when it wins both', async () => {
      await given({ title: 'Nvidia rises' }, { title: 'Congress votes', excerpt: 'About Nvidia.' });

      const { highlights, articles } = await search({});

      expect(highlights && idOf(highlights.mostRelevant)).toBe(highlights && idOf(highlights.latest));
      expect(articles.map(titleOf)).toEqual(['Congress votes']);
    });
  });

  it('should sort by date without passing mentions when sorting by latest', async () => {
    await given(
      { title: 'Nvidia old', publishedAt: hoursAgo(50) },
      { title: 'Nvidia new', publishedAt: hoursAgo(2) },
      { title: 'Congress votes', excerpt: 'A passing mention of Nvidia.', publishedAt: hoursAgo(1) },
    );

    const result = await search({ sort: 'latest' });

    expect(result).toMatchObject({ total: 2, highlights: null });
    expect(result.articles.map(titleOf)).toEqual(['Nvidia new', 'Nvidia old']);
  });

  it.each<{ filter: Partial<SearchCriteria>; expected: string }>([
    { filter: { language: 'fr' }, expected: 'Nvidia en France' },
    { filter: { sourceId: 'npr' }, expected: 'Nvidia on NPR' },
    { filter: { publishedSince: hoursAgo(24) }, expected: 'Nvidia today' },
  ])('should respect the filter $filter', async ({ filter, expected }) => {
    const old = hoursAgo(30);
    await given(
      { title: 'Nvidia en France', language: 'fr', publishedAt: old },
      { title: 'Nvidia on NPR', sourceId: 'npr', publishedAt: old },
      { title: 'Nvidia today', publishedAt: hoursAgo(1) },
    );

    const result = await search(filter);

    expect(result.total).toBe(1);
    expect(allTitles(result)).toEqual([expected]);
  });

  it('should keep the pages stable when articles arrive in between', async () => {
    await given(
      ...Array.from({ length: 7 }, (_, index) => ({ title: `Nvidia ${index}`, publishedAt: hoursAgo(index) })),
    );
    const first = await search({ limit: 3 });

    await given({ title: 'Nvidia breaking', collectedAt: new Date(NOW.getTime() + 1), publishedAt: NOW });
    const second = await search({ limit: 3, offset: 3 });

    expect(first).toMatchObject({ total: 7, hasMore: true });
    expect(second).toMatchObject({ total: 7, hasMore: false });
    const shown = [...allTitles(first), ...second.articles.map(titleOf)];
    expect(shown.toSorted()).toEqual([0, 1, 2, 3, 4, 5, 6].map((index) => `Nvidia ${index}`));
  });

  it('should mark the matched words', async () => {
    await given({ title: 'La réforme des retraites <b>', excerpt: 'Une reforme.', language: 'fr' });

    const { highlights } = await search({ query: 'réforme', language: 'fr' });

    expect(highlights?.mostRelevant.title).toEqual([
      { text: 'La ', isMatch: false },
      { text: 'réforme', isMatch: true },
      { text: ' des retraites <b>', isMatch: false },
    ]);
    expect(highlights?.mostRelevant.excerpt).toEqual([
      { text: 'Une ', isMatch: false },
      { text: 'reforme', isMatch: true },
      { text: '.', isMatch: false },
    ]);
  });
});
