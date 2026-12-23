import type { Feed } from './source-catalogue';

export interface FeedItem {
  url: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  publishedAt: Date | null;
}

export abstract class FeedReader {
  abstract read(feed: Feed): Promise<FeedItem[]>;
}
