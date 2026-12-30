import { z } from 'zod';

export const QUERY_MAX_LENGTH = 200;
const SOURCE_ID_MAX_LENGTH = 50;

// PostgreSQL refuses NUL characters, and no search needs any other control character.
const printable = z.string().regex(/^\P{Cc}*$/u, 'Control characters are not allowed');

export const languageSchema = z.enum(['en', 'fr']);
export const languageQuerySchema = z.object({ language: languageSchema.default('en') });
export const searchSortSchema = z.enum(['relevance', 'latest']);
export const searchPeriodSchema = z.enum(['24h', '7d']);

export const sourceSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export const sourceListSchema = z.array(sourceSchema);

export const indexStatusSchema = z.object({
  isCollecting: z.boolean(),
  articleCount: z.int().nonnegative(),
  sourceCount: z.int().nonnegative(),
  lastCollectedAt: z.iso.datetime().nullable(),
});

export const articleSchema = z.object({
  id: z.uuid(),
  url: z.url(),
  title: z.string(),
  excerpt: z.string(),
  imageUrl: z.url().nullable(),
  language: languageSchema,
  source: sourceSchema,
  publishedAt: z.iso.datetime(),
});

export const topStorySchema = z.object({
  article: articleSchema,
  sourceCount: z.int().positive(),
});

export const topStoryListSchema = z.array(topStorySchema);

export const textSegmentSchema = z.object({
  text: z.string(),
  isMatch: z.boolean(),
});

export const foundArticleSchema = articleSchema.extend({
  titleSegments: z.array(textSegmentSchema),
  excerptSegments: z.array(textSegmentSchema),
});

export const searchNewsQuerySchema = languageQuerySchema.extend({
  q: printable
    .trim()
    .min(1, 'A search needs at least one word')
    .max(QUERY_MAX_LENGTH, `A search must be at most ${QUERY_MAX_LENGTH} characters`),
  sort: searchSortSchema.default('relevance'),
  since: searchPeriodSchema.optional(),
  source: printable.min(1).max(SOURCE_ID_MAX_LENGTH).optional(),
  cursor: z.string().optional(),
});

export const searchNewsResponseSchema = z.object({
  matchMode: z.enum(['all', 'any']),
  total: z.int().nonnegative(),
  highlights: z.object({ mostRelevant: foundArticleSchema, latest: foundArticleSchema }).nullable(),
  articles: z.array(foundArticleSchema),
  nextCursor: z.string().nullable(),
});

export type Language = z.infer<typeof languageSchema>;
export type LanguageQuery = z.infer<typeof languageQuerySchema>;
export type SearchSort = z.infer<typeof searchSortSchema>;
export type SearchPeriod = z.infer<typeof searchPeriodSchema>;
export type SourceDto = z.infer<typeof sourceSchema>;
export type IndexStatusDto = z.infer<typeof indexStatusSchema>;
export type ArticleDto = z.infer<typeof articleSchema>;
export type TopStoryDto = z.infer<typeof topStorySchema>;
export type TextSegmentDto = z.infer<typeof textSegmentSchema>;
export type FoundArticleDto = z.infer<typeof foundArticleSchema>;
export type SearchNewsQuery = z.infer<typeof searchNewsQuerySchema>;
export type SearchNewsResponse = z.infer<typeof searchNewsResponseSchema>;
