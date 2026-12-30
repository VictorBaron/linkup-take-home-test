import type { Language } from '../../domain/source-catalogue';
import type { TopStory } from '../../domain/top-stories';
import type { TopStoryRepository } from '../../domain/top-story.repository';

export class InMemoryTopStoryRepository implements TopStoryRepository {
  private stories: TopStory[] = [];

  async replaceAll(stories: TopStory[]): Promise<void> {
    this.stories = [...stories];
  }

  async findByLanguage(language: Language): Promise<TopStory[]> {
    return this.stories.filter(({ article }) => article.toSnapshot().language === language);
  }
}
