import { beforeEach, describe, expect, it } from 'vitest';
import { CollectionRun } from '../domain/collection-run';
import { type Language, SourceCatalogue } from '../domain/source-catalogue';
import { InMemoryFeedReader } from '../infrastructure/feeds/in-memory-feed-reader';
import { InMemoryArticleRepository } from '../infrastructure/persistence/in-memory-article.repository';
import { InMemoryCollectionRunRepository } from '../infrastructure/persistence/in-memory-collection-run.repository';
import { InMemoryTopStoryRepository } from '../infrastructure/persistence/in-memory-top-story.repository';
import { aFeed, aFeedItem } from '../news.fixture';
import { CollectNews } from './collect-news.use-case';

const BBC = aFeed({ url: 'https://bbc.test/rss', sourceId: 'bbc' });
const RFI = aFeed({ url: 'https://rfi.test/rss', sourceId: 'rfi', language: 'fr' });

const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * 60_000);

describe('CollectNews', () => {
  let reader: InMemoryFeedReader;
  let articles: InMemoryArticleRepository;
  let runs: InMemoryCollectionRunRepository;
  let topStories: InMemoryTopStoryRepository;
  let collectNews: CollectNews;

  beforeEach(() => {
    reader = new InMemoryFeedReader();
    articles = new InMemoryArticleRepository();
    runs = new InMemoryCollectionRunRepository();
    topStories = new InMemoryTopStoryRepository();
    const catalogue = new SourceCatalogue({ sources: [], feeds: [BBC, RFI] });
    collectNews = new CollectNews(catalogue, reader, articles, runs, topStories);
    reader.givenItems(BBC, [aFeedItem({ url: 'https://bbc.test/1', title: 'English' })]);
    reader.givenItems(RFI, [aFeedItem({ url: 'https://rfi.test/1', title: 'French' })]);
  });

  const givenLastRunFinished = (finishedAt: Date) =>
    runs.save(CollectionRun.finish({ startedAt: finishedAt, finishedAt, failedFeedCount: 0 }));

  const savedTitles = (): string[] => articles.all().map((article) => article.toSnapshot().title);

  it('should save the articles of every feed', async () => {
    await collectNews.execute();

    expect(savedTitles()).toEqual(['English', 'French']);
    expect((await runs.findLatest())?.toSnapshot()).toMatchObject({ failedFeedCount: 0 });
  });

  it('should keep the other articles when a feed fails', async () => {
    reader.givenFailure(BBC);

    await collectNews.execute();

    expect(savedTitles()).toEqual(['French']);
    expect((await runs.findLatest())?.toSnapshot()).toMatchObject({ failedFeedCount: 1 });
  });

  it('should store one article when two feeds contain it', async () => {
    reader.givenItems(BBC, [aFeedItem({ url: 'https://bbc.test/1?utm_source=a' })]);
    reader.givenItems(RFI, [aFeedItem({ url: 'https://bbc.test/1?utm_source=b' })]);

    await collectNews.execute();

    expect(savedTitles()).toHaveLength(1);
  });

  it('should skip an unusable item', async () => {
    reader.givenItems(BBC, [aFeedItem({ title: ' ' }), aFeedItem({ url: 'https://bbc.test/2', title: 'Valid' })]);

    await collectNews.execute();

    expect(savedTitles()).toEqual(['Valid', 'French']);
  });

  it('should not make an old article look new when its date is missing', async () => {
    const lastWeek = minutesAgo(7 * 24 * 60);
    reader.givenItems(BBC, [
      aFeedItem({ url: 'https://bbc.test/1', publishedAt: null }),
      aFeedItem({ url: 'https://bbc.test/2', publishedAt: lastWeek }),
    ]);

    await collectNews.execute();

    expect(articles.all()[0]?.toSnapshot().publishedAt).toEqual(lastWeek);
  });

  it('should rank the stories of the last 24 hours in each language after a collection', async () => {
    const hoursAgo = (hours: number): Date => minutesAgo(hours * 60);
    reader.givenItems(BBC, [
      aFeedItem({ url: 'https://bbc.test/1', title: 'Earthquake strikes Tokyo', publishedAt: hoursAgo(23) }),
      aFeedItem({ url: 'https://bbc.test/2', title: 'Football final tonight', publishedAt: hoursAgo(25) }),
    ]);
    reader.givenItems(RFI, [
      aFeedItem({ url: 'https://rfi.test/1', title: 'Earthquake strikes Tokyo', publishedAt: hoursAgo(1) }),
    ]);

    await collectNews.execute();

    const urlsIn = async (language: Language): Promise<string[]> =>
      (await topStories.findByLanguage(language)).map(({ article }) => article.toSnapshot().url);
    expect(await urlsIn('en')).toEqual(['https://bbc.test/1']);
    expect(await urlsIn('fr')).toEqual(['https://rfi.test/1']);
  });

  it('should do nothing when the last run is recent', async () => {
    await givenLastRunFinished(minutesAgo(14));

    await collectNews.execute();

    expect(savedTitles()).toEqual([]);
  });

  it('should collect again when the last run is outdated', async () => {
    await givenLastRunFinished(minutesAgo(15));

    await collectNews.execute();

    expect(savedTitles()).toEqual(['English', 'French']);
  });

  it('should not record the run when every feed fails', async () => {
    reader.givenFailure(BBC);
    reader.givenFailure(RFI);

    await collectNews.execute();

    expect(await runs.findLatest()).toBeNull();
  });

  it('should run once when called twice at the same time', async () => {
    const release = reader.hold();

    const first = collectNews.execute();
    const second = collectNews.execute();
    expect(collectNews.isCollecting).toBe(true);
    release();
    await Promise.all([first, second]);

    expect(runs.all()).toHaveLength(1);
    expect(collectNews.isCollecting).toBe(false);
  });

  it('should be ready to collect again when saving fails', async () => {
    articles.saveAll = () => Promise.reject(new Error('Database down'));

    await expect(collectNews.execute()).rejects.toThrow('Database down');

    expect(collectNews.isCollecting).toBe(false);
    expect(await runs.findLatest()).toBeNull();
  });
});
