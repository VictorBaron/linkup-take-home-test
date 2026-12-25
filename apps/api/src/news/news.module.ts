import { Module } from '@nestjs/common';
import { CollectNews } from './application/collect-news.use-case';
import { GetIndexStatus } from './application/get-index-status.use-case';
import { ListSources } from './application/list-sources.use-case';
import { ListTopStories } from './application/list-top-stories.use-case';
import { SearchNews } from './application/search-news.use-case';
import { ArticleRepository } from './domain/article.repository';
import { ArticleSearch } from './domain/article-search';
import { CollectionRunRepository } from './domain/collection-run.repository';
import { FeedReader } from './domain/feed-reader';
import { SourceCatalogue } from './domain/source-catalogue';
import { TopStoryRepository } from './domain/top-story.repository';
import { newsCatalogue } from './infrastructure/catalogue/news-catalogue';
import { RssFeedReader } from './infrastructure/feeds/rss-feed-reader';
import { NewsController } from './infrastructure/http/news.controller';
import { NewsPresenter } from './infrastructure/http/news.presenter';
import { PostgresArticleSearch } from './infrastructure/persistence/postgres-article-search';
import { PrismaArticleRepository } from './infrastructure/persistence/prisma-article.repository';
import { PrismaCollectionRunRepository } from './infrastructure/persistence/prisma-collection-run.repository';
import { PrismaTopStoryRepository } from './infrastructure/persistence/prisma-top-story.repository';
import { CollectionScheduler } from './infrastructure/scheduling/collection.scheduler';

const FEED_LIMITS = { timeoutMs: 10_000, maxBytes: 5_000_000 };

@Module({
  controllers: [NewsController],
  providers: [
    CollectNews,
    GetIndexStatus,
    ListSources,
    ListTopStories,
    SearchNews,
    NewsPresenter,
    CollectionScheduler,
    { provide: SourceCatalogue, useValue: newsCatalogue },
    { provide: FeedReader, useFactory: () => new RssFeedReader(FEED_LIMITS) },
    { provide: ArticleRepository, useClass: PrismaArticleRepository },
    { provide: ArticleSearch, useClass: PostgresArticleSearch },
    { provide: CollectionRunRepository, useClass: PrismaCollectionRunRepository },
    { provide: TopStoryRepository, useClass: PrismaTopStoryRepository },
  ],
})
export class NewsModule {}
