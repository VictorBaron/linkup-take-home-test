import type { Article } from './article';
import type { Language } from './source-catalogue';

export type SearchSort = 'relevance' | 'latest';

export interface SearchCriteria {
  query: string;
  /** Also decides how the query is read: "ai" is a topic in English, and a verb to ignore in French. */
  language: Language;
  sort: SearchSort;
  /** Moment of the search: articles collected later are ignored and ages are computed from it. */
  asOf: Date;
  offset: number;
  limit: number;
  sourceId?: string;
  publishedSince?: Date;
}

export interface TextSegment {
  text: string;
  isMatch: boolean;
}

export interface FoundArticle {
  article: Article;
  title: TextSegment[];
  excerpt: TextSegment[];
}

export interface Highlights {
  mostRelevant: FoundArticle;
  latest: FoundArticle;
}

export interface SearchResult {
  /** Whether the articles contain all the words of the query, or only some of them. */
  matchMode: 'all' | 'any';
  total: number;
  hasMore: boolean;
  /**
   * Only when sorting by relevance and when articles have all the words: a partial match can be off topic.
   * Highlighted articles are never in `articles`.
   */
  highlights: Highlights | null;
  articles: FoundArticle[];
}

export abstract class ArticleSearch {
  abstract search(criteria: SearchCriteria): Promise<SearchResult>;
}
