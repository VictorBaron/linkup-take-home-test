import { describe, expect, it } from 'vitest';
import { parseFeed } from './feed-parser';

const rss = (items: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>Feed</title>${items}</channel></rss>`;

describe('parseFeed', () => {
  it('should read an RSS item as plain text', () => {
    const items = parseFeed(
      rss(`<item>
        <title><![CDATA[Le "grand" débat]]></title>
        <link>https://a.test/1?x=1&amp;y=2</link>
        <description>&lt;p&gt;AT&amp;amp;T &amp;eacute;t&amp;eacute; &lt;a href="https://b.test"&gt;more&lt;/a&gt;&lt;/p&gt;</description>
        <pubDate>Wed, 23 Dec 2026 14:03:09 +0100</pubDate>
        <media:thumbnail url="https://img.test/1.jpg" width="240"/>
      </item>`),
    );

    expect(items).toEqual([
      {
        url: 'https://a.test/1?x=1&y=2',
        title: 'Le "grand" débat',
        excerpt: 'AT&T été more',
        imageUrl: 'https://img.test/1.jpg',
        publishedAt: new Date('2026-12-23T13:03:09.000Z'),
      },
    ]);
  });

  it('should read an RDF feed with its own date field', () => {
    const items =
      parseFeed(`<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns:dc="http://purl.org/dc/elements/1.1/">
      <channel><title>Feed</title></channel>
      <item><title>One</title><link>https://a.test/1</link><dc:date>2026-12-23T13:41:00Z</dc:date></item></rdf:RDF>`);

    expect(items).toMatchObject([{ title: 'One', excerpt: '', publishedAt: new Date('2026-12-23T13:41:00Z') }]);
  });

  it('should read an Atom entry and prefer its publication date', () => {
    const items = parseFeed(`<feed xmlns="http://www.w3.org/2005/Atom"><title>Feed</title><entry>
      <title type="html"><![CDATA[One &amp; two]]></title>
      <link rel="alternate" href="https://a.test/1"/>
      <updated>2026-12-23T10:00:00Z</updated><published>2026-12-23T09:00:00Z</published>
      <summary type="html">Short</summary><content type="html">Long</content></entry></feed>`);

    expect(items).toMatchObject([
      {
        url: 'https://a.test/1',
        title: 'One & two',
        excerpt: 'Short',
        publishedAt: new Date('2026-12-23T09:00:00Z'),
      },
    ]);
  });

  it('should keep the widest image and ignore videos', () => {
    const [item] = parseFeed(
      rss(`<item><title>One</title><link>https://a.test/1</link>
        <media:content url="https://img.test/140.jpg" width="140"/>
        <media:content url="https://img.test/700.jpg" width="700"/>
        <enclosure url="https://img.test/video.mp4" type="video/mp4" width="1920"/></item>`),
    );

    expect(item?.imageUrl).toBe('https://img.test/700.jpg');
  });

  it('should keep the item when its date is unreadable', () => {
    const items = parseFeed(rss('<item><title>One</title><link>https://a.test/1</link><pubDate>soon</pubDate></item>'));

    expect(items).toMatchObject([{ title: 'One', publishedAt: null }]);
  });

  it('should return the other items when one has no link', () => {
    const items = parseFeed(
      rss('<item><title>Broken</title></item><item><title>One</title><link>https://a.test/1</link></item>'),
    );

    expect(items.map(({ title }) => title)).toEqual(['One']);
  });

  it.each(['<item/>', '<item>Only text</item>'])('should return the other items when one is %s', (broken) => {
    const items = parseFeed(rss(`${broken}<item><title>Valid</title><link>https://a.test/1</link></item>`));

    expect(items.map(({ title }) => title)).toEqual(['Valid']);
  });

  it('should return nothing when the feed is empty', () => {
    expect(parseFeed(rss(''))).toEqual([]);
  });

  it('should throw when the document is not a feed', () => {
    expect(() => parseFeed('<html><body>Blocked</body></html>')).toThrow('Not a feed');
  });
});
