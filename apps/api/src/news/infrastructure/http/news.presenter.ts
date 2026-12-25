import { Injectable } from '@nestjs/common';
import type { ArticleDto, FoundArticleDto, IndexStatusDto, SearchNewsResponse, TopStoryDto } from '@repo/contracts';
import type { IndexStatus } from '../../application/get-index-status.use-case';
import type { SearchPage } from '../../application/search-news.use-case';
import type { Article } from '../../domain/article';
import type { FoundArticle } from '../../domain/article-search';
import { SourceCatalogue } from '../../domain/source-catalogue';
import type { TopStory } from '../../domain/top-stories';
import { encodeCursor } from './search-cursor';

@Injectable()
export class NewsPresenter {
  constructor(private readonly catalogue: SourceCatalogue) {}

  toIndexStatusDto({ lastCollectedAt, ...status }: IndexStatus): IndexStatusDto {
    return { ...status, lastCollectedAt: lastCollectedAt?.toISOString() ?? null };
  }

  toSearchNewsResponse({ highlights, articles, nextPosition, ...page }: SearchPage): SearchNewsResponse {
    return {
      ...page,
      highlights: highlights && {
        mostRelevant: this.toFoundArticleDto(highlights.mostRelevant),
        latest: this.toFoundArticleDto(highlights.latest),
      },
      articles: articles.map((article) => this.toFoundArticleDto(article)),
      nextCursor: nextPosition && encodeCursor(nextPosition),
    };
  }

  toTopStoryDtos(stories: TopStory[]): TopStoryDto[] {
    return stories.map(({ article, sourceCount }) => ({ article: this.toArticleDto(article), sourceCount }));
  }

  private toFoundArticleDto({ article, title, excerpt }: FoundArticle): FoundArticleDto {
    return { ...this.toArticleDto(article), titleSegments: title, excerptSegments: excerpt };
  }

  private toArticleDto(article: Article): ArticleDto {
    const { id, url, title, excerpt, imageUrl, language, sourceId, publishedAt } = article.toSnapshot();
    return {
      id,
      url,
      title,
      excerpt,
      imageUrl,
      language,
      source: { id: sourceId, name: this.catalogue.nameOf(sourceId) },
      publishedAt: publishedAt.toISOString(),
    };
  }
}
