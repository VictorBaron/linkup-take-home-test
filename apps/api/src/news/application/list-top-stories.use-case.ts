import { Injectable } from '@nestjs/common';
import type { TopStory } from '../domain/top-stories';
import { TopStoryRepository } from '../domain/top-story.repository';

@Injectable()
export class ListTopStories {
  constructor(private readonly topStories: TopStoryRepository) {}

  execute(): Promise<TopStory[]> {
    return this.topStories.findAll();
  }
}
