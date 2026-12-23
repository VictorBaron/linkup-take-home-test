import { createServer, type RequestListener, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, describe, expect, it } from 'vitest';
import { aFeed } from '../../news.fixture';
import { RssFeedReader } from './rss-feed-reader';

const FEED = '<rss><channel><item><title>Été</title><link>https://a.test/1</link></item></channel></rss>';

describe('RssFeedReader', () => {
  let server: Server | undefined;

  const givenServer = async (listener: RequestListener) => {
    const started = createServer(listener);
    server = started;
    await new Promise<void>((resolve) => started.listen(0, '127.0.0.1', resolve));
    return aFeed({ url: `http://127.0.0.1:${(started.address() as AddressInfo).port}/rss` });
  };

  afterEach(() => {
    server?.closeAllConnections();
    server?.close();
  });

  const reader = new RssFeedReader({ timeoutMs: 200, maxBytes: 1_000 });

  it('should read the items of a feed', async () => {
    const feed = await givenServer((_, response) => response.end(FEED));

    expect(await reader.read(feed)).toMatchObject([{ title: 'Été' }]);
  });

  it('should follow the encoding declared by the feed', async () => {
    const xml = `<?xml version="1.0" encoding="ISO-8859-1"?>${FEED}`;
    const feed = await givenServer((_, response) => response.end(Buffer.from(xml, 'latin1')));

    expect(await reader.read(feed)).toMatchObject([{ title: 'Été' }]);
  });

  it('should fail when the source answers with an error', async () => {
    const feed = await givenServer((_, response) => response.writeHead(500).end());

    await expect(reader.read(feed)).rejects.toThrow('500');
  });

  it('should fail when the feed is too large', async () => {
    const feed = await givenServer((_, response) => response.end('x'.repeat(1_001)));

    await expect(reader.read(feed)).rejects.toThrow('larger than');
  });

  it('should fail when the source is too slow', async () => {
    const feed = await givenServer(() => undefined);

    await expect(reader.read(feed)).rejects.toThrow(/timeout/i);
  });
});
