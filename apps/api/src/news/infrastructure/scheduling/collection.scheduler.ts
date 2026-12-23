import { Injectable, Logger, type OnApplicationBootstrap, type OnApplicationShutdown } from '@nestjs/common';
import { CollectNews } from '../../application/collect-news.use-case';

const CHECK_INTERVAL_MS = 60_000;

/** Asks often, because the use case itself decides whether a collection is due. */
@Injectable()
export class CollectionScheduler implements OnApplicationBootstrap, OnApplicationShutdown {
  private readonly logger = new Logger(CollectionScheduler.name);
  private timer?: NodeJS.Timeout;

  constructor(private readonly collectNews: CollectNews) {}

  onApplicationBootstrap(): void {
    this.timer = setInterval(() => void this.collect(), CHECK_INTERVAL_MS);
    void this.collect();
  }

  onApplicationShutdown(): void {
    clearInterval(this.timer);
  }

  private async collect(): Promise<void> {
    try {
      await this.collectNews.execute();
    } catch (error) {
      this.logger.error('The collection failed', error);
    }
  }
}
