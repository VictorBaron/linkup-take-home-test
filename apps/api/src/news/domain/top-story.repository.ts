import type { Language } from './source-catalogue';
import type { TopStory } from './top-stories';

export abstract class TopStoryRepository {
  /** The stories of every language. Within a language, their order is the ranking. */
  abstract replaceAll(stories: TopStory[]): Promise<void>;
  abstract findByLanguage(language: Language): Promise<TopStory[]>;
}
