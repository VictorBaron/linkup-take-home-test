import type { ArticleDto, FoundArticleDto, SearchNewsResponse, TopStoryDto } from '@repo/contracts';

export const anArticle = (overrides: Partial<ArticleDto> = {}): ArticleDto => {
  const id = overrides.id ?? crypto.randomUUID();
  return {
    id,
    url: `https://www.bbc.co.uk/news/${id}`,
    title: 'Nvidia unveils a new chip',
    excerpt: 'The company expects strong demand.',
    imageUrl: null,
    language: 'en',
    source: { id: 'bbc', name: 'BBC' },
    publishedAt: new Date(Date.now() - 9 * 3_600_000).toISOString(),
    ...overrides,
  };
};

export const aFoundArticle = (overrides: Partial<FoundArticleDto> = {}): FoundArticleDto => {
  const article = anArticle(overrides);
  return {
    ...article,
    titleSegments: [{ text: article.title, isMatch: false }],
    excerptSegments: [{ text: article.excerpt, isMatch: false }],
    ...overrides,
  };
};

export const aTopStory = ({
  sourceCount = 1,
  ...article
}: Partial<ArticleDto> & { sourceCount?: number }): TopStoryDto => ({
  article: anArticle(article),
  sourceCount,
});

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
