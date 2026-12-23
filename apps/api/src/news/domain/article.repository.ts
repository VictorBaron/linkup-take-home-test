import type { Article } from './article';

export interface IndexSize {
  articleCount: number;
  sourceCount: number;
}

export abstract class ArticleRepository {
  /** An article whose url is already known only updates its title, excerpt and image. */
  abstract saveAll(articles: Article[]): Promise<void>;
  abstract findPublishedSince(date: Date): Promise<Article[]>;
  abstract count(): Promise<IndexSize>;
}
