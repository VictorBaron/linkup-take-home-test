import type { TopStory } from '../../domain/top-stories';
import type { TopStoryRepository } from '../../domain/top-story.repository';

export class InMemoryTopStoryRepository implements TopStoryRepository {
  private stories: TopStory[] = [];

  async replaceAll(stories: TopStory[]): Promise<void> {
    this.stories = [...stories];
  }

  async findAll(): Promise<TopStory[]> {
    return [...this.stories];
  }
}
