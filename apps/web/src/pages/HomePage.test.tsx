import type { IndexStatusDto, TopStoryDto } from '@repo/contracts';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { aSearchResponse, aTopStory } from '@/modules/news/news.fixture';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

const FILLED: IndexStatusDto = {
  isCollecting: false,
  articleCount: 1284,
  sourceCount: 28,
  lastCollectedAt: '2026-01-10T12:00:00.000Z',
};
const EMPTY: IndexStatusDto = { isCollecting: false, articleCount: 0, sourceCount: 0, lastCollectedAt: null };

const givenIndexStatus = (status: () => IndexStatusDto): void =>
  server.use(http.get('*/v1/index-status', () => HttpResponse.json(status())));

const givenTopStories = (respond: (language: string | null) => TopStoryDto[] | null): void =>
  server.use(
    http.get('*/v1/top-stories', ({ request }) => {
      const stories = respond(new URL(request.url).searchParams.get('language'));
      return stories ? HttpResponse.json(stories) : HttpResponse.json(null, { status: 500 });
    }),
  );

const storyList = (): Promise<HTMLElement> => screen.findByRole('list', { name: 'Top stories' });

const submitQuery = async (query: string): Promise<void> => {
  await userEvent.type(screen.getByRole('searchbox', { name: 'Search the news' }), query);
  await userEvent.click(screen.getByRole('button', { name: 'Search' }));
};

describe('HomePage', () => {
  beforeEach(() => {
    givenIndexStatus(() => FILLED);
    givenTopStories(() => []);
    server.use(
      http.get('*/v1/search', () => HttpResponse.json(aSearchResponse())),
      http.get('*/v1/sources', () => HttpResponse.json([])),
    );
  });

  it('should show the stories in their order with the number of outlets', async () => {
    givenTopStories(() => [
      aTopStory({ title: 'Earthquake in Tokyo', url: 'https://www.bbc.co.uk/news/1', sourceCount: 5 }),
      aTopStory({ title: 'Football final' }),
    ]);

    renderApp({ route: '/' });

    const [first, second] = within(await storyList()).getAllByRole('listitem');
    if (!first || !second) throw new Error('Expected two stories');
    expect(within(first).getByRole('link', { name: 'Earthquake in Tokyo' })).toHaveAttribute(
      'href',
      'https://www.bbc.co.uk/news/1',
    );
    expect(within(first).getByText('Covered by 5 outlets')).toBeVisible();
    expect(within(second).getByRole('link', { name: 'Football final' })).toBeVisible();
    expect(within(second).queryByText(/Covered by/)).not.toBeInTheDocument();
  });

  it('should search from the home page', async () => {
    const { currentUrl } = renderApp({ route: '/' });

    await submitQuery('nvidia chips');

    expect(await screen.findByText('42 articles')).toBeVisible();
    expect(currentUrl()).toBe('/search?q=nvidia+chips');
  });

  it('should show stories and search in French when French is chosen', async () => {
    givenTopStories((language) => [aTopStory({ title: language === 'fr' ? 'Séisme à Tokyo' : 'Earthquake in Tokyo' })]);
    const { currentUrl } = renderApp({ route: '/' });
    expect(await screen.findByRole('link', { name: 'Earthquake in Tokyo' })).toBeVisible();

    await userEvent.click(screen.getByRole('radio', { name: 'Français' }));

    expect(await screen.findByRole('link', { name: 'Séisme à Tokyo' })).toBeVisible();
    expect(currentUrl()).toBe('/?language=fr');
    await submitQuery('climat');
    expect(currentUrl()).toBe('/search?q=climat&language=fr');
  });

  it('should show the stories when a failed loading is retried', async () => {
    let isDown = true;
    givenTopStories(() => (isDown ? null : [aTopStory({ title: 'Football final' })]));
    renderApp({ route: '/' });
    expect(await screen.findByRole('alert')).toHaveTextContent('The top stories could not be loaded');

    isDown = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(within(await storyList()).getByRole('link', { name: 'Football final' })).toBeVisible();
  });

  it('should still search when the stories fail', async () => {
    givenTopStories(() => null);
    renderApp({ route: '/' });
    await screen.findByRole('alert');

    await submitQuery('nvidia');

    expect(await screen.findByText('42 articles')).toBeVisible();
  });

  it('should show the stories by itself once the first collection ends', async () => {
    let isCollected = false;
    givenIndexStatus(() => (isCollected ? FILLED : { ...EMPTY, isCollecting: true }));
    givenTopStories(() => (isCollected ? [aTopStory({ title: 'Football final' })] : []));
    renderApp({ route: '/' });
    expect(await screen.findByText('The first stories are on their way…')).toBeVisible();

    isCollected = true;

    expect(await screen.findByRole('link', { name: 'Football final' }, { timeout: 4_000 })).toBeVisible();
  });

  it('should say that there is no story when nothing is being collected', async () => {
    givenIndexStatus(() => EMPTY);

    renderApp({ route: '/' });

    expect(await screen.findByText(/No stories yet/)).toBeVisible();
  });
});
