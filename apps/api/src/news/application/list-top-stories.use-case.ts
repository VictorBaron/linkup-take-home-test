import { Injectable } from '@nestjs/common';
import type { Language } from '../domain/source-catalogue';
import type { TopStory } from '../domain/top-stories';
import { TopStoryRepository } from '../domain/top-story.repository';

@Injectable()
export class ListTopStories {
  constructor(private readonly topStories: TopStoryRepository) {}

  execute(language: Language): Promise<TopStory[]> {
    return this.topStories.findByLanguage(language);
  }
}
