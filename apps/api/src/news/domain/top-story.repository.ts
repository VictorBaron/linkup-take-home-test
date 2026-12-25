import type { TopStory } from './top-stories';

export abstract class TopStoryRepository {
  /** The given order is the ranking. */
  abstract replaceAll(stories: TopStory[]): Promise<void>;
  abstract findAll(): Promise<TopStory[]>;
}
