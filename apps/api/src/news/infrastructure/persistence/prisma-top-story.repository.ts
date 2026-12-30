import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import type { Language } from '../../domain/source-catalogue';
import type { TopStory } from '../../domain/top-stories';
import type { TopStoryRepository } from '../../domain/top-story.repository';
import { toArticle } from './article.mapper';

@Injectable()
export class PrismaTopStoryRepository implements TopStoryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async replaceAll(stories: TopStory[]): Promise<void> {
    const data = stories.map(({ article, sourceCount }, index) => ({
      rank: index + 1,
      articleId: article.toSnapshot().id,
      sourceCount,
    }));
    await this.prisma.$transaction([this.prisma.topStory.deleteMany(), this.prisma.topStory.createMany({ data })]);
  }

  async findByLanguage(language: Language): Promise<TopStory[]> {
    const rows = await this.prisma.topStory.findMany({
      where: { article: { language } },
      include: { article: true },
      orderBy: { rank: 'asc' },
    });
    return rows.map(({ article, sourceCount }) => ({ article: toArticle(article), sourceCount }));
  }
}
