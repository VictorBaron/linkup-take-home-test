import type { FoundArticleDto, SearchNewsResponse } from '@repo/contracts';

export const aFoundArticle = (overrides: Partial<FoundArticleDto> = {}): FoundArticleDto => {
  const { title = 'Nvidia unveils a new chip', excerpt = 'The company expects strong demand.' } = overrides;
  const id = overrides.id ?? crypto.randomUUID();
  return {
    id,
    url: `https://www.bbc.co.uk/news/${id}`,
    title,
    excerpt,
    imageUrl: null,
    language: 'en',
    source: { id: 'bbc', name: 'BBC' },
    publishedAt: new Date(Date.now() - 9 * 3_600_000).toISOString(),
    titleSegments: [{ text: title, isMatch: false }],
    excerptSegments: [{ text: excerpt, isMatch: false }],
    ...overrides,
  };
};

export const aSearchResponse = (overrides: Partial<SearchNewsResponse> = {}): SearchNewsResponse => ({
  matchMode: 'all',
  total: 42,
  highlights: {
    mostRelevant: aFoundArticle({ title: 'The best match' }),
    latest: aFoundArticle({ title: 'The newest match' }),
  },
  articles: [aFoundArticle({ title: 'A third article' }), aFoundArticle({ title: 'A fourth article' })],
  nextCursor: null,
  ...overrides,
});
