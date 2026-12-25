import { describe, expect, it } from 'vitest';
import { anArticle } from '../news.fixture';
import type { Article } from './article';
import { rankTopStories, type TopStory } from './top-stories';

interface Coverage {
  title: string;
  sourceIds: string[];
  publishedAt?: Date;
}

const covered = ({ title, sourceIds, publishedAt = new Date('2026-01-01T10:00:00.000Z') }: Coverage): Article[] =>
  sourceIds.map((sourceId) => anArticle({ title, sourceId, publishedAt }));

const describeStories = (stories: TopStory[]) =>
  stories.map(({ article, sourceCount }) => [article.toSnapshot().title, sourceCount]);

describe('rankTopStories', () => {
  it('should put the subject covered by the most sources first', () => {
    const stories = rankTopStories([
      ...covered({ title: 'Football final tonight', sourceIds: ['bbc', 'rfi'] }),
      ...covered({ title: 'Earthquake strikes Tokyo', sourceIds: ['bbc', 'rfi', 'npr'] }),
    ]);

    expect(describeStories(stories)).toEqual([
      ['Earthquake strikes Tokyo', 3],
      ['Football final tonight', 2],
    ]);
  });

  it('should group titles that tell the same event with other words', () => {
    const stories = rankTopStories([
      ...covered({ title: 'Major earthquake strikes Tokyo', sourceIds: ['bbc'] }),
      ...covered({ title: 'Tokyo hit by strong earthquakes', sourceIds: ['npr'] }),
      ...covered({ title: 'Football final tonight', sourceIds: ['rfi'] }),
      ...covered({ title: 'New budget voted in parliament', sourceIds: ['dw'] }),
    ]);

    expect(stories).toHaveLength(3);
    expect(stories[0]?.sourceCount).toBe(2);
  });

  it('should count a source once when it has several articles', () => {
    const stories = rankTopStories(covered({ title: 'Earthquake strikes Tokyo', sourceIds: ['bbc', 'bbc', 'rfi'] }));

    expect(describeStories(stories)).toEqual([['Earthquake strikes Tokyo', 2]]);
  });

  it('should put the newest first when subjects have as many sources', () => {
    const stories = rankTopStories([
      ...covered({ title: 'Football final tonight', sourceIds: ['bbc'], publishedAt: new Date('2026-01-01T08:00Z') }),
      ...covered({ title: 'Earthquake strikes Tokyo', sourceIds: ['bbc'], publishedAt: new Date('2026-01-01T09:00Z') }),
    ]);

    expect(describeStories(stories).map(([title]) => title)).toEqual([
      'Earthquake strikes Tokyo',
      'Football final tonight',
    ]);
  });

  it('should skip an article when only a shared neighbour links it to a pick', () => {
    const older = new Date('2026-01-01T09:00:00.000Z');

    const stories = rankTopStories([
      ...covered({ title: 'Quake Tokyo tower', sourceIds: ['bbc', 'npr', 'rfi', 'dw'] }),
      ...covered({ title: 'Quake Tokyo harbour ferry', sourceIds: ['npr'], publishedAt: older }),
      ...covered({ title: 'Harbour ferry strike', sourceIds: ['rfi'], publishedAt: older }),
    ]);

    expect(describeStories(stories)).toEqual([['Quake Tokyo tower', 4]]);
  });

  it('should not group titles when they only share common words', () => {
    const stories = rankTopStories([
      ...covered({ title: 'Minister says he resigned after the vote', sourceIds: ['bbc'] }),
      ...covered({ title: 'Doctor says she recovered after the surgery', sourceIds: ['rfi'] }),
    ]);

    expect(stories.map(({ sourceCount }) => sourceCount)).toEqual([1, 1]);
  });

  it('should keep nine stories at most', () => {
    const subjects = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Golf', 'Hotel', 'India', 'Juliet'];

    const stories = rankTopStories(subjects.flatMap((title) => covered({ title, sourceIds: ['bbc'] })));

    expect(stories).toHaveLength(9);
  });

  it('should have no story when there is no article', () => {
    expect(rankTopStories([])).toEqual([]);
  });
});
