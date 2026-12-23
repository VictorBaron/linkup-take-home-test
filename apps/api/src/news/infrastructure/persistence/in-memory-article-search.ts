import type { Article } from '../../domain/article';
import type {
  ArticleSearch,
  FoundArticle,
  SearchCriteria,
  SearchResult,
  TextSegment,
} from '../../domain/article-search';
import type { InMemoryArticleRepository } from './in-memory-article.repository';

interface Marking {
  text: string;
  query: string;
}

const toSegments = ({ text, query }: Marking): TextSegment[] => {
  const start = text.toLowerCase().indexOf(query);
  if (start === -1) return [{ text, isMatch: false }];
  const end = start + query.length;
  return [
    { text: text.slice(0, start), isMatch: false },
    { text: text.slice(start, end), isMatch: true },
    { text: text.slice(end), isMatch: false },
  ].filter((segment) => segment.text);
};

const publicationTime = (article: Article): number => article.toSnapshot().publishedAt.getTime();
const textLength = (article: Article): number =>
  article.toSnapshot().title.length + article.toSnapshot().excerpt.length;

/** Finds the query as it is typed. The shorter the article, the more relevant. */
export class InMemoryArticleSearch implements ArticleSearch {
  constructor(private readonly articles: InMemoryArticleRepository) {}

  async search(criteria: SearchCriteria): Promise<SearchResult> {
    const query = criteria.query.toLowerCase();
    const matches = this.findMatches(criteria);
    const byDate = matches.toSorted((a, b) => publicationTime(b) - publicationTime(a));
    const [latest] = byDate;
    const [mostRelevant] = matches.toSorted((a, b) => textLength(a) - textLength(b));

    const toFound = (article: Article): FoundArticle => {
      const { title, excerpt } = article.toSnapshot();
      return { article, title: toSegments({ text: title, query }), excerpt: toSegments({ text: excerpt, query }) };
    };
    const highlights =
      criteria.sort === 'relevance' && latest && mostRelevant
        ? { mostRelevant: toFound(mostRelevant), latest: toFound(latest) }
        : null;
    const list = highlights ? byDate.filter((article) => article !== latest && article !== mostRelevant) : byDate;
    const end = criteria.offset + criteria.limit;
    return {
      matchMode: 'all',
      total: matches.length,
      hasMore: end < list.length,
      highlights,
      articles: list.slice(criteria.offset, end).map(toFound),
    };
  }

  private findMatches({ query, asOf, language, sourceId, publishedSince }: SearchCriteria): Article[] {
    return this.articles.all().filter((article) => {
      const snapshot = article.toSnapshot();
      return (
        `${snapshot.title} ${snapshot.excerpt}`.toLowerCase().includes(query.toLowerCase()) &&
        snapshot.collectedAt <= asOf &&
        (!language || snapshot.language === language) &&
        (!sourceId || snapshot.sourceId === sourceId) &&
        (!publishedSince || snapshot.publishedAt >= publishedSince)
      );
    });
  }
}
