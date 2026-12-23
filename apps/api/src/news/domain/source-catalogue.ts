export type Language = 'en' | 'fr';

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

  listSources(): Source[] {
    return this.catalogue.sources.toSorted((a, b) => a.name.localeCompare(b.name));
  }

  // Articles outlive the catalogue: a source removed from it can still have some.
  nameOf(sourceId: string): string {
    return this.catalogue.sources.find(({ id }) => id === sourceId)?.name ?? sourceId;
  }
}
