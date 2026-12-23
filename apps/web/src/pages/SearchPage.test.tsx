import type { IndexStatusDto, SearchNewsResponse } from '@repo/contracts';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HttpResponse, http } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { aFoundArticle, aSearchResponse } from '@/modules/news/news.fixture';
import { renderApp } from '@/test/render-app';
import { server } from '@/test/server';

const INDEX: IndexStatusDto = {
  isCollecting: false,
  articleCount: 1284,
  sourceCount: 28,
  lastCollectedAt: new Date().toISOString(),
};
const NO_RESULT = aSearchResponse({ total: 0, highlights: null, articles: [] });

const givenIndexStatus = (status: IndexStatusDto): void =>
  server.use(http.get('*/v1/index-status', () => HttpResponse.json(status)));

const givenSearch = (respond: (query: URLSearchParams) => SearchNewsResponse | null): URLSearchParams[] => {
  const requests: URLSearchParams[] = [];
  server.use(
    http.get('*/v1/search', ({ request }) => {
      const query = new URL(request.url).searchParams;
      requests.push(query);
      const response = respond(query);
      return response ? HttpResponse.json(response) : HttpResponse.json(null, { status: 500 });
    }),
  );
  return requests;
};

// The footer also describes the index.
const results = () => within(screen.getByRole('main'));

const searchField = (): HTMLElement => screen.getByRole('searchbox', { name: 'Search the news' });

const submitQuery = async (query: string): Promise<void> => {
  const user = userEvent.setup();
  await user.clear(searchField());
  if (query) await user.type(searchField(), query);
  await user.click(screen.getByRole('button', { name: 'Search' }));
};

describe('SearchPage', () => {
  beforeEach(() => {
    givenIndexStatus(INDEX);
    server.use(http.get('*/v1/sources', () => HttpResponse.json([{ id: 'bbc', name: 'BBC' }])));
  });

  it('should show both highlights and the list', async () => {
    givenSearch(() => aSearchResponse());

    renderApp({ route: '/search?q=nvidia' });

    const mostRelevant = await screen.findByRole('article', { name: 'Most relevant' });
    expect(within(mostRelevant).getByRole('link', { name: 'The best match' })).toBeVisible();
    const latest = screen.getByRole('article', { name: 'Latest' });
    expect(within(latest).getByRole('link', { name: 'The newest match' })).toBeVisible();
    expect(within(screen.getByRole('list', { name: 'More results' })).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.getByText('42 articles')).toBeVisible();
  });

  it('should show one card when both highlights are the same article', async () => {
    const article = aFoundArticle({ title: 'The only winner' });
    givenSearch(() => aSearchResponse({ highlights: { mostRelevant: article, latest: article } }));

    renderApp({ route: '/search?q=nvidia' });

    expect(await screen.findByRole('article', { name: 'Most relevant and latest' })).toBeVisible();
    expect(screen.getAllByRole('link', { name: 'The only winner' })).toHaveLength(1);
  });

  it('should show no list when every article is highlighted', async () => {
    givenSearch(() => aSearchResponse({ total: 2, articles: [] }));

    renderApp({ route: '/search?q=nvidia' });

    expect(await screen.findByText('2 articles')).toBeVisible();
    expect(screen.queryByRole('list', { name: 'More results' })).not.toBeInTheDocument();
  });

  it('should open the publisher in a new tab', async () => {
    const article = aFoundArticle({ title: 'Read me', url: 'https://www.bbc.co.uk/news/1' });
    givenSearch(() => aSearchResponse({ articles: [article] }));

    renderApp({ route: '/search?q=nvidia' });

    const link = await screen.findByRole('link', { name: 'Read me' });
    expect(link).toHaveAttribute('href', 'https://www.bbc.co.uk/news/1');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });

  it('should mark the matched words', async () => {
    const titleSegments = [
      { text: 'Nvidia', isMatch: true },
      { text: ' rises', isMatch: false },
    ];
    givenSearch(() => aSearchResponse({ articles: [aFoundArticle({ title: 'Nvidia rises', titleSegments })] }));

    renderApp({ route: '/search?q=nvidia' });

    expect(await screen.findByRole('link', { name: 'Nvidia rises' })).toBeVisible();
    expect(screen.getByText('Nvidia', { selector: 'mark' })).toBeVisible();
  });

  it('should offer other news when articles only have some of the words', async () => {
    givenSearch(() => aSearchResponse({ matchMode: 'any', highlights: null }));

    renderApp({ route: '/search?q=nvidia+zebra' });

    expect(await screen.findByText('No article has all your words.')).toBeVisible();
    const list = screen.getByRole('list', { name: 'Other news you might be interested in' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(screen.queryByRole('article', { name: 'Most relevant' })).not.toBeInTheDocument();
  });

  it('should search again when a new query is submitted', async () => {
    const requests = givenSearch((query) =>
      aSearchResponse({ articles: [aFoundArticle({ title: `About ${query.get('q')}` })] }),
    );
    const { currentUrl } = renderApp({ route: '/search?q=nvidia' });
    await screen.findByRole('link', { name: 'About nvidia' });

    await submitQuery('retraites');

    expect(await screen.findByRole('link', { name: 'About retraites' })).toBeVisible();
    expect(requests.at(-1)?.get('q')).toBe('retraites');
    expect(currentUrl()).toBe('/search?q=retraites');
    expect(searchField()).toHaveValue('retraites');
  });

  it('should explain instead of searching when the field is blank', async () => {
    const requests = givenSearch(() => aSearchResponse());
    renderApp({ route: '/search?q=nvidia' });
    await screen.findByText('42 articles');

    await submitQuery('');

    expect(await screen.findByText('A search needs at least one word')).toBeVisible();
    expect(searchField()).toHaveAccessibleDescription('A search needs at least one word');
    expect(requests).toHaveLength(1);
  });

  it('should show a loading state, then recover when a failed search is retried', async () => {
    let isDown = true;
    givenSearch(() => (isDown ? null : aSearchResponse()));
    renderApp({ route: '/search?q=nvidia' });
    expect(results().getByRole('status')).toHaveTextContent('Searching…');
    expect(await screen.findByRole('alert')).toHaveTextContent('The search failed');
    expect(searchField()).toHaveValue('nvidia');

    isDown = false;
    await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('42 articles')).toBeVisible();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('should give the size of the index when nothing matches', async () => {
    givenSearch(() => NO_RESULT);

    renderApp({ route: '/search?q=zebra' });

    expect(await screen.findByRole('heading', { name: 'Nothing found for “zebra”' })).toBeVisible();
    expect(await results().findByText(/1,284 articles/)).toBeVisible();
    expect(screen.getByText(/Try fewer words/)).toBeVisible();
  });

  it('should wait for the first articles when the index is empty, then show the results', async () => {
    let isFilled = false;
    server.use(
      http.get('*/v1/index-status', () =>
        HttpResponse.json(isFilled ? INDEX : { ...INDEX, isCollecting: true, articleCount: 0, lastCollectedAt: null }),
      ),
    );
    givenSearch(() => (isFilled ? aSearchResponse() : NO_RESULT));
    renderApp({ route: '/search?q=nvidia' });
    expect(await results().findByText('Collecting the first articles…')).toBeVisible();

    isFilled = true;

    expect(await screen.findByText('42 articles', {}, { timeout: 4_000 })).toBeVisible();
  });

  it('should go home when the query is missing', async () => {
    const { currentUrl } = renderApp({ route: '/search' });

    expect(await screen.findByRole('heading', { level: 1 })).toBeVisible();
    expect(currentUrl()).toBe('/');
  });

  it('should search from the home page', async () => {
    givenSearch(() => aSearchResponse());
    const { currentUrl } = renderApp({ route: '/' });

    await submitQuery('nvidia chips');

    expect(await screen.findByText('42 articles')).toBeVisible();
    expect(currentUrl()).toBe('/search?q=nvidia+chips');
  });
});
