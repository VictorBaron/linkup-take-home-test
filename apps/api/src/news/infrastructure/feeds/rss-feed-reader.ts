import { Logger } from '@nestjs/common';
import type { FeedItem, FeedReader } from '../../domain/feed-reader';
import type { Feed } from '../../domain/source-catalogue';
import { parseFeed } from './feed-parser';

const USER_AGENT = 'news-search-engine/1.0';

interface FeedLimits {
  timeoutMs: number;
  maxBytes: number;
}

const readBody = async ({ response, maxBytes }: { response: Response; maxBytes: number }): Promise<Buffer> => {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    if (size > maxBytes) throw new Error(`Feed is larger than ${maxBytes} bytes`);
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

const decodeXml = (body: Buffer): string => {
  const declaration = body.subarray(0, 200).toString('latin1');
  const encoding = /<\?xml[^>]*encoding=["']([^"']+)["']/.exec(declaration)?.[1] ?? 'utf-8';
  return new TextDecoder(encoding).decode(body);
};

export class RssFeedReader implements FeedReader {
  private readonly logger = new Logger(RssFeedReader.name);

  constructor(private readonly limits: FeedLimits) {}

  async read(feed: Feed): Promise<FeedItem[]> {
    try {
      return await this.fetchItems(feed);
    } catch (error) {
      this.logger.warn(`Could not read ${feed.url}: ${error instanceof Error ? error.message : String(error)}`);
      throw error;
    }
  }

  private async fetchItems({ url }: Feed): Promise<FeedItem[]> {
    const { timeoutMs, maxBytes } = this.limits;
    const response = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!response.ok) throw new Error(`Source answered ${response.status}`);
    return parseFeed(decodeXml(await readBody({ response, maxBytes })));
  }
}
