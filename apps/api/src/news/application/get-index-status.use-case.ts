import { Injectable } from '@nestjs/common';
import { ArticleRepository } from '../domain/article.repository';
import { CollectionRunRepository } from '../domain/collection-run.repository';
import { CollectNews } from './collect-news.use-case';

export interface IndexStatus {
  isCollecting: boolean;
  articleCount: number;
  sourceCount: number;
  lastCollectedAt: Date | null;
}

@Injectable()
export class GetIndexStatus {
  constructor(
    private readonly articles: ArticleRepository,
    private readonly runs: CollectionRunRepository,
    private readonly collectNews: CollectNews,
  ) {}

  async execute(): Promise<IndexStatus> {
    const [size, lastRun] = await Promise.all([this.articles.count(), this.runs.findLatest()]);
    return {
      ...size,
      isCollecting: this.collectNews.isCollecting,
      lastCollectedAt: lastRun?.toSnapshot().finishedAt ?? null,
    };
  }
}
