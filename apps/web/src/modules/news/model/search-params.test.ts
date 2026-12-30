import { describe, expect, it } from 'vitest';
import { parseSearchParams, type SearchParams, toSearchPath } from './search-params';

const parsePath = (path: string): SearchParams => parseSearchParams(new URL(path, 'http://localhost').searchParams);

describe('search params', () => {
  it('should come back unchanged when written to the URL and read again', () => {
    const params: SearchParams = {
      q: 'c++ & "l’été"',
      sort: 'latest',
      language: 'fr',
      since: '7d',
      source: 'le-monde',
    };

    expect(parsePath(toSearchPath(params))).toEqual(params);
  });

  it('should leave the defaults out of the URL', () => {
    expect(toSearchPath({ q: 'nvidia', sort: 'relevance', language: 'en' })).toBe('/search?q=nvidia');
  });

  it('should use the defaults when values are unknown', () => {
    expect(parsePath('/search?q=nvidia&sort=foo&language=de&since=1y&source=')).toEqual({
      q: 'nvidia',
      sort: 'relevance',
      language: 'en',
    });
  });

  it('should have an empty query when it is missing or blank', () => {
    expect(parsePath('/search').q).toBe('');
    expect(parsePath('/search?q=%20%20').q).toBe('');
  });
});
