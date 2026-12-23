import { Injectable } from '@nestjs/common';
import { ArticleSearch, type SearchResult, type SearchSort } from '../domain/article-search';
import type { Language } from '../domain/source-catalogue';

const PAGE_SIZE = 20;
const HOUR_MS = 3_600_000;
const PERIOD_HOURS = { '24h': 24, '7d': 7 * 24 } as const;

/** Where a page starts, and the moment of the first search, so that every page sees the same results. */
export interface PagePosition {
  asOf: Date;
  offset: number;
}

interface SearchNewsCommand {
  query: string;
  sort: SearchSort;
  language?: Language;
  since?: keyof typeof PERIOD_HOURS;
  sourceId?: string;
  position?: PagePosition;
}

export interface SearchPage extends Omit<SearchResult, 'hasMore'> {
  nextPosition: PagePosition | null;
}

@Injectable()
export class SearchNews {
  constructor(private readonly articleSearch: ArticleSearch) {}

  async execute({ since, position, ...criteria }: SearchNewsCommand): Promise<SearchPage> {
    const { asOf, offset } = position ?? { asOf: new Date(), offset: 0 };
    const { hasMore, highlights, ...result } = await this.articleSearch.search({
      ...criteria,
      publishedSince: since && new Date(asOf.getTime() - PERIOD_HOURS[since] * HOUR_MS),
      asOf,
      offset,
      limit: PAGE_SIZE,
    });
    return {
      ...result,
      highlights: offset === 0 ? highlights : null,
      nextPosition: hasMore ? { asOf, offset: offset + PAGE_SIZE } : null,
    };
  }
}
