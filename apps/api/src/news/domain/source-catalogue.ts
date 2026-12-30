export const LANGUAGES = ['en', 'fr'] as const;

export type Language = (typeof LANGUAGES)[number];

export interface Source {
  id: string;
  name: string;
}

export interface Feed {
  url: string;
  sourceId: string;
  language: Language;
}

interface Catalogue {
  sources: Source[];
  feeds: Feed[];
}

export class SourceCatalogue {
  constructor(private readonly catalogue: Catalogue) {}

  listFeeds(): Feed[] {
    return this.catalogue.feeds;
  }

  listSources(language: Language): Source[] {
    const feeds = this.catalogue.feeds.filter((feed) => feed.language === language);
    const sourceIds = new Set(feeds.map(({ sourceId }) => sourceId));
    return this.catalogue.sources
      .filter(({ id }) => sourceIds.has(id))
      .toSorted((a, b) => a.name.localeCompare(b.name));
  }

  // Articles outlive the catalogue: a source removed from it can still have some.
  nameOf(sourceId: string): string {
    return this.catalogue.sources.find(({ id }) => id === sourceId)?.name ?? sourceId;
  }
}
