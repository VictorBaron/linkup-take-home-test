import { XMLParser } from 'fast-xml-parser';
import { convert } from 'html-to-text';
import { z } from 'zod';
import type { FeedItem } from '../../domain/feed-reader';

const ALWAYS_LISTS = new Set(['item', 'entry', 'link', 'content', 'thumbnail', 'enclosure', 'group']);

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@',
  removeNSPrefix: true,
  parseTagValue: false,
  isArray: (name) => ALWAYS_LISTS.has(name),
});

const nodeSchema = z.preprocess(
  (node) => (typeof node === 'string' ? { '#text': node } : node),
  z.object({
    '#text': z.string().default(''),
    '@url': z.string().optional(),
    '@href': z.string().optional(),
    '@rel': z.string().optional(),
    '@type': z.string().default(''),
    '@medium': z.string().default(''),
    '@width': z.coerce.number().catch(0),
  }),
);
type XmlNode = z.infer<typeof nodeSchema>;

// Without namespaces, <title> and <media:title> share a name: the first one is the item's own.
const textSchema = z
  .preprocess((value) => (Array.isArray(value) ? value[0] : value), nodeSchema)
  .transform((node) => node['#text'])
  .catch('');
const nodesSchema = z.array(nodeSchema).catch([]);

const itemSchema = z.object({
  title: textSchema,
  link: nodesSchema,
  description: textSchema,
  summary: textSchema,
  pubDate: textSchema,
  date: textSchema,
  published: textSchema,
  updated: textSchema,
  content: nodesSchema,
  thumbnail: nodesSchema,
  enclosure: nodesSchema,
  group: z.array(z.object({ content: nodesSchema, thumbnail: nodesSchema })).catch([]),
});
type XmlItem = z.infer<typeof itemSchema>;

const itemsSchema = z
  .array(itemSchema.nullable().catch(null))
  .default([])
  .transform((items) => items.filter((item) => item !== null));

const channelSchema = z.object({ item: itemsSchema });
const documentSchema = z.union([
  z.object({ rss: z.object({ channel: channelSchema }) }).transform(({ rss }) => rss.channel.item),
  z.object({ RDF: channelSchema }).transform(({ RDF }) => RDF.item),
  z.object({ feed: z.object({ entry: itemsSchema }) }).transform(({ feed }) => feed.entry),
]);

const toPlainText = (html: string): string =>
  convert(html, {
    wordwrap: false,
    selectors: [
      { selector: 'a', options: { ignoreHref: true } },
      { selector: 'img', format: 'skip' },
    ],
  })
    .replace(/\s+/g, ' ')
    .trim();

const findUrl = ({ link }: XmlItem): string => {
  const own = link.find((node) => !node['@rel'] || node['@rel'] === 'alternate');
  return (own?.['#text'] || own?.['@href'] || '').trim();
};

const findExcerpt = ({ description, summary, content }: XmlItem): string => {
  const candidates = [description, summary, ...content.map((node) => node['#text'])];
  return candidates.map(toPlainText).find(Boolean) ?? '';
};

const isVideoOrAudio = (node: XmlNode): boolean =>
  /^(video|audio)/.test(node['@type']) || /^(video|audio)$/.test(node['@medium']);

const findImageUrl = (item: XmlItem): string | null => {
  const media = [item, ...item.group].flatMap(({ content, thumbnail }) => [...content, ...thumbnail]);
  const [widest] = [...media, ...item.enclosure]
    .filter((node) => node['@url'] && !isVideoOrAudio(node))
    .toSorted((a, b) => b['@width'] - a['@width']);
  return widest?.['@url'] ?? null;
};

const findDate = ({ pubDate, date, published, updated }: XmlItem): Date | null => {
  const parsed = new Date(pubDate || date || published || updated);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

const toFeedItem = (item: XmlItem): FeedItem => ({
  url: findUrl(item),
  title: toPlainText(item.title),
  excerpt: findExcerpt(item),
  imageUrl: findImageUrl(item),
  publishedAt: findDate(item),
});

export const parseFeed = (xml: string): FeedItem[] => {
  const document = documentSchema.safeParse(xmlParser.parse(xml));
  if (!document.success) throw new Error('Not a feed');
  return document.data.map(toFeedItem).filter(({ url }) => url);
};
