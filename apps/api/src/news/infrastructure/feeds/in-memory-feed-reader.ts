import type { FeedItem, FeedReader } from '../../domain/feed-reader';
import type { Feed } from '../../domain/source-catalogue';

export class InMemoryFeedReader implements FeedReader {
  private readonly itemsByUrl = new Map<string, FeedItem[]>();
  private ready: Promise<void> = Promise.resolve();

  givenItems({ url }: Feed, items: FeedItem[]): void {
    this.itemsByUrl.set(url, items);
  }

  givenFailure({ url }: Feed): void {
    this.itemsByUrl.delete(url);
  }

  /** Blocks every read until the returned function is called. */
  hold(): () => void {
    let release = (): void => undefined;
    this.ready = new Promise((resolve) => {
      release = resolve;
    });
    return release;
  }

  async read({ url }: Feed): Promise<FeedItem[]> {
    await this.ready;
    const items = this.itemsByUrl.get(url);
    if (!items) throw new Error(`Feed unavailable: ${url}`);
    return items;
  }
}
