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

  it('should offer the other language when nothing matches', async () => {
    givenSearch((query) => (query.get('language') === 'fr' ? aSearchResponse() : NO_RESULT));
    const { currentUrl } = renderApp({ route: '/search?q=zebra' });
    expect(await screen.findByRole('heading', { name: 'Nothing found for “zebra”' })).toBeVisible();
    expect(screen.getByText(/Try fewer words/)).toBeVisible();

    await userEvent.click(screen.getByRole('button', { name: 'Search in French' }));

    expect(await screen.findByText('42 articles')).toBeVisible();
    expect(currentUrl()).toBe('/search?q=zebra&language=fr');
  });

  it('should offer the other language when articles only have some of the words', async () => {
    givenSearch(() => aSearchResponse({ matchMode: 'any', highlights: null }));

    renderApp({ route: '/search?q=retraite+zebra&language=fr' });

    expect(await screen.findByRole('button', { name: 'Search in English' })).toBeVisible();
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

  it('should say that nothing could be collected when the index stays empty', async () => {
    givenIndexStatus({ isCollecting: false, articleCount: 0, sourceCount: 0, lastCollectedAt: null });

    renderApp({ route: '/search?q=nvidia' });

    expect(await results().findByText(/^No articles collected yet/)).toBeVisible();
    expect(results().queryByText('Collecting the first articles…')).not.toBeInTheDocument();
  });

  it('should mention the filters when they may explain the missing words', async () => {
    givenSearch(() => aSearchResponse({ matchMode: 'any', highlights: null }));

    renderApp({ route: '/search?q=nvidia+zebra&since=24h' });

    expect(await screen.findByText('No article has all your words with these filters.')).toBeVisible();
  });

  it('should announce each step of a search in the same place', async () => {
    givenSearch((query) => (query.get('q') === 'zebra' ? NO_RESULT : aSearchResponse()));
    renderApp({ route: '/search?q=nvidia' });
    const status = results().getByRole('status');
    expect(status).toHaveTextContent('Searching…');

    expect(await screen.findByText('42 articles')).toBe(status);
    await submitQuery('zebra');

    expect(await screen.findByText('0 articles')).toBe(status);
  });

  it('should go home when the query is missing', async () => {
    server.use(http.get('*/v1/top-stories', () => HttpResponse.json([])));
    const { currentUrl } = renderApp({ route: '/search' });

    expect(await screen.findByRole('heading', { level: 1 })).toBeVisible();
    expect(currentUrl()).toBe('/');
  });

  describe('sorting and filtering', () => {
    const sortOption = (name: string) => screen.getByRole('radio', { name });
    const language = (name: string) => screen.getByRole('radio', { name });
    const filter = (name: string) => screen.getByRole('combobox', { name });

    it('should sort by latest when chosen', async () => {
      const requests = givenSearch((query) =>
        query.get('sort') === 'latest' ? aSearchResponse({ total: 30, highlights: null }) : aSearchResponse(),
      );
      const { currentUrl } = renderApp({ route: '/search?q=nvidia' });
      await screen.findByText('42 articles');
      expect(sortOption('Relevance')).toBeChecked();

      await userEvent.click(sortOption('Latest'));

      expect(await screen.findByText('30 articles')).toBeVisible();
      expect(screen.queryByRole('article')).not.toBeInTheDocument();
      expect(sortOption('Latest')).toBeChecked();
      expect(requests.at(-1)?.get('sort')).toBe('latest');
      expect(currentUrl()).toBe('/search?q=nvidia&sort=latest');
    });

    it.each([
      ['Period', 'Last 24 hours', 'since', '24h'],
      ['Outlet', 'BBC', 'source', 'bbc'],
    ])('should filter by %s when %s is chosen', async (name, option, parameter, value) => {
      const requests = givenSearch((query) => aSearchResponse({ total: query.has(parameter) ? 7 : 42 }));
      const { currentUrl } = renderApp({ route: '/search?q=nvidia' });
      await screen.findByText('42 articles');
      await screen.findByRole('option', { name: option });

      await userEvent.selectOptions(filter(name), option);

      expect(await screen.findByText('7 articles')).toBeVisible();
      expect(requests.at(-1)?.get(parameter)).toBe(value);
      expect(currentUrl()).toBe(`/search?q=nvidia&${parameter}=${value}`);
    });

    it('should search the other language without the outlet when the language changes', async () => {
      const requests = givenSearch((query) => aSearchResponse({ total: query.get('language') === 'fr' ? 7 : 42 }));
      const { currentUrl } = renderApp({ route: '/search?q=nvidia&since=7d&source=bbc' });
      await screen.findByText('42 articles');
      expect(language('English')).toBeChecked();

      await userEvent.click(language('Français'));

      expect(await screen.findByText('7 articles')).toBeVisible();
      expect(requests.at(-1)?.has('source')).toBe(false);
      expect(currentUrl()).toBe('/search?q=nvidia&language=fr&since=7d');
    });

    it('should only offer the outlets of the chosen language', async () => {
      givenSearch(() => aSearchResponse());
      server.use(
        http.get('*/v1/sources', ({ request }) => {
          const isFrench = new URL(request.url).searchParams.get('language') === 'fr';
          return HttpResponse.json([isFrench ? { id: 'rfi', name: 'RFI' } : { id: 'bbc', name: 'BBC' }]);
        }),
      );

      renderApp({ route: '/search?q=nvidia&language=fr' });

      expect(await screen.findByRole('option', { name: 'RFI' })).toBeInTheDocument();
      expect(screen.queryByRole('option', { name: 'BBC' })).not.toBeInTheDocument();
    });

    it('should keep the language when going back to the home page', async () => {
      givenSearch(() => aSearchResponse());

      renderApp({ route: '/search?q=nvidia&language=fr' });

      expect(screen.getByRole('link', { name: 'News search engine' })).toHaveAttribute('href', '/?language=fr');
    });

    it('should restore the controls when the page is opened from a URL', async () => {
      givenSearch(() => aSearchResponse());

      renderApp({ route: '/search?q=nvidia&since=7d&language=fr&source=bbc&sort=latest' });

      expect(await screen.findByRole('option', { name: 'BBC' })).toBeInTheDocument();
      expect(filter('Outlet')).toHaveValue('bbc');
      expect(filter('Period')).toHaveValue('7d');
      expect(language('Français')).toBeChecked();
      expect(sortOption('Latest')).toBeChecked();
    });

    it('should keep the filters when a new query is submitted', async () => {
      givenSearch(() => aSearchResponse());
      const { currentUrl } = renderApp({ route: '/search?q=nvidia&language=fr' });
      await screen.findByText('42 articles');

      await submitQuery('climat');

      expect(currentUrl()).toBe('/search?q=climat&language=fr');
    });

    it('should clear only the filters when they leave nothing', async () => {
      givenSearch((query) => (query.has('since') ? NO_RESULT : aSearchResponse()));
      const { currentUrl } = renderApp({ route: '/search?q=nvidia&sort=latest&language=fr&since=24h' });

      await userEvent.click(await screen.findByRole('button', { name: 'Clear filters' }));

      expect(await screen.findByText('42 articles')).toBeVisible();
      expect(currentUrl()).toBe('/search?q=nvidia&sort=latest&language=fr');
    });

    it('should not offer to clear filters when there are none', async () => {
      givenSearch(() => NO_RESULT);

      renderApp({ route: '/search?q=zebra' });

      expect(await screen.findByRole('heading', { name: 'Nothing found for “zebra”' })).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Clear filters' })).not.toBeInTheDocument();
    });

    it('should still search when the outlets fail to load', async () => {
      server.use(http.get('*/v1/sources', () => HttpResponse.json(null, { status: 500 })));
      givenSearch(() => aSearchResponse());

      renderApp({ route: '/search?q=nvidia' });

      expect(await screen.findByText('42 articles')).toBeVisible();
      expect(filter('Outlet')).toBeDisabled();
    });
  });

  describe('loading more', () => {
    const FIRST = aSearchResponse({ articles: [aFoundArticle({ title: 'On page one' })], nextCursor: 'page+two' });
    const SECOND = aSearchResponse({ highlights: null, articles: [aFoundArticle({ title: 'On page two' })] });

    it('should append the next articles until the end', async () => {
      const requests = givenSearch((query) => (query.has('cursor') ? SECOND : FIRST));
      renderApp({ route: '/search?q=nvidia' });

      await userEvent.click(await screen.findByRole('button', { name: 'Load more' }));

      expect(await screen.findByRole('link', { name: 'On page two' })).toBeVisible();
      expect(screen.getByRole('link', { name: 'On page one' })).toBeVisible();
      expect(screen.getByRole('article', { name: 'Most relevant' })).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument();
      expect(requests.at(-1)?.get('cursor')).toBe('page+two');
    });

    it('should keep the articles when the next ones fail, then load them on retry', async () => {
      let isDown = true;
      givenSearch((query) => {
        if (!query.has('cursor')) return FIRST;
        return isDown ? null : SECOND;
      });
      renderApp({ route: '/search?q=nvidia' });
      await userEvent.click(await screen.findByRole('button', { name: 'Load more' }));
      expect(await screen.findByRole('alert')).toHaveTextContent('More articles could not be loaded');
      expect(screen.getByRole('link', { name: 'On page one' })).toBeVisible();

      isDown = false;
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));

      expect(await screen.findByRole('link', { name: 'On page two' })).toBeVisible();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
