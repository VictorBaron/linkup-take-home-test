import { randomUUID } from 'node:crypto';
import type { FeedItem } from './feed-reader';
import type { Feed, Language } from './source-catalogue';

const EXCERPT_MAX_LENGTH = 300;
const TRACKING_PARAMETER = /^(utm_.*|at_.*|maca|traffic_source)$/;

export interface ArticleSnapshot {
  id: string;
  url: string;
  title: string;
  excerpt: string;
  imageUrl: string | null;
  language: Language;
  sourceId: string;
  publishedAt: Date;
  collectedAt: Date;
}

interface CollectedItem {
  item: FeedItem;
  feed: Feed;
  collectedAt: Date;
}

const parseHttpUrl = (value: string): URL | null => {
  const url = URL.parse(value);
  return url && ['http:', 'https:'].includes(url.protocol) ? url : null;
};

const removeTracking = (url: URL): URL => {
  const cleaned = new URL(url);
  cleaned.hash = '';
  for (const name of [...cleaned.searchParams.keys()]) {
    if (TRACKING_PARAMETER.test(name)) cleaned.searchParams.delete(name);
  }
  return cleaned;
};

// Private-use characters are reserved: the search uses them to mark matched words.
// \p{Cs} is half of an emoji, which PostgreSQL refuses.
const cleanText = (text: string): string =>
  text
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Co}\p{Cs}]/gu, '')
    .trim();

const shorten = (text: string): string => {
  if (text.length <= EXCERPT_MAX_LENGTH) return text;
  const cut = text.slice(0, EXCERPT_MAX_LENGTH - 1).replace(/\p{Cs}/gu, '');
  return `${cut.slice(0, cut.lastIndexOf(' ')).trimEnd() || cut}…`;
};

export class Article {
  private constructor(private readonly state: ArticleSnapshot) {}

  /** Returns null when the item cannot become an article: feeds are not ours to correct. */
  static collect({ item, feed, collectedAt }: CollectedItem): Article | null {
    const url = parseHttpUrl(item.url);
    const title = cleanText(item.title);
    if (!url || !title) return null;

    return new Article({
      id: randomUUID(),
      url: removeTracking(url).toString(),
      title,
      excerpt: shorten(cleanText(item.excerpt)),
      imageUrl: item.imageUrl ? (parseHttpUrl(item.imageUrl)?.toString() ?? null) : null,
      language: feed.language,
      sourceId: feed.sourceId,
      publishedAt: item.publishedAt && item.publishedAt <= collectedAt ? item.publishedAt : collectedAt,
      collectedAt,
    });
  }

  static fromSnapshot(snapshot: ArticleSnapshot): Article {
    return new Article({ ...snapshot });
  }

  toSnapshot(): ArticleSnapshot {
    return { ...this.state };
  }
}
