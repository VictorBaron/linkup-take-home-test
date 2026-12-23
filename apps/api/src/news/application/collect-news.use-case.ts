import { Injectable } from '@nestjs/common';
import { mapWithConcurrency } from '../../shared/map-with-concurrency';
import { Article } from '../domain/article';
import { ArticleRepository } from '../domain/article.repository';
import { CollectionRun } from '../domain/collection-run';
import { CollectionRunRepository } from '../domain/collection-run.repository';
import { type FeedItem, FeedReader } from '../domain/feed-reader';
import { type Feed, SourceCatalogue } from '../domain/source-catalogue';

const FEEDS_READ_AT_ONCE = 8;

interface FeedReading {
  feed: Feed;
  items: FeedItem[];
}

const toArticles = (readings: FeedReading[]): Article[] => {
  const collectedAt = new Date();
  const articles = readings
    .flatMap(({ feed, items }) => items.map((item) => Article.collect({ item, feed, collectedAt })))
    .filter((article) => article !== null);
  return [...new Map(articles.map((article) => [article.toSnapshot().url, article])).values()];
};

@Injectable()
export class CollectNews {
  private isRunning = false;

  constructor(
    private readonly catalogue: SourceCatalogue,
    private readonly feedReader: FeedReader,
    private readonly articles: ArticleRepository,
    private readonly runs: CollectionRunRepository,
  ) {}

  get isCollecting(): boolean {
    return this.isRunning;
  }

  async execute(): Promise<void> {
    if (this.isRunning) return;

    this.isRunning = true;
    try {
      await this.collectIfOutdated();
    } finally {
      this.isRunning = false;
    }
  }

  private async collectIfOutdated(): Promise<void> {
    const startedAt = new Date();
    const lastRun = await this.runs.findLatest();
    if (lastRun && !lastRun.isOutdated(startedAt)) return;

    const feeds = this.catalogue.listFeeds();
    const readings = await this.readFeeds(feeds);
    // Not recording a complete failure lets the next attempt start without waiting.
    if (readings.length === 0) return;

    await this.articles.saveAll(toArticles(readings));
    const failedFeedCount = feeds.length - readings.length;
    await this.runs.save(CollectionRun.finish({ startedAt, finishedAt: new Date(), failedFeedCount }));
  }

  private async readFeeds(feeds: Feed[]): Promise<FeedReading[]> {
    const readings = await mapWithConcurrency({
      items: feeds,
      limit: FEEDS_READ_AT_ONCE,
      run: (feed) => this.readFeed(feed),
    });
    return readings.filter((reading) => reading !== null);
  }

  // The reader reports why a feed failed; here a failure only means one feed less.
  private async readFeed(feed: Feed): Promise<FeedReading | null> {
    try {
      return { feed, items: await this.feedReader.read(feed) };
    } catch {
      return null;
    }
  }
}
