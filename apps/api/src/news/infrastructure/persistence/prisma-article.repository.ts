import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import type { Article } from '../../domain/article';
import type { ArticleRepository, IndexSize } from '../../domain/article.repository';
import { toArticle } from './article.mapper';

@Injectable()
export class PrismaArticleRepository implements ArticleRepository {
  constructor(private readonly prisma: PrismaService) {}

  // One statement for the whole batch: a Prisma upsert per article would mean over a thousand queries per collection.
  async saveAll(articles: Article[]): Promise<void> {
    const rows = JSON.stringify(articles.map((article) => article.toSnapshot()));
    await this.prisma.$executeRaw`
      INSERT INTO articles (id, url, title, excerpt, image_url, language, source_id, published_at, collected_at)
      SELECT id, url, title, excerpt, "imageUrl", language, "sourceId", "publishedAt", "collectedAt"
      FROM jsonb_to_recordset(${rows}::jsonb) AS row (
        id uuid, url text, title text, excerpt text, "imageUrl" text, language text, "sourceId" text,
        "publishedAt" timestamptz, "collectedAt" timestamptz
      )
      ON CONFLICT (url) DO UPDATE
      SET title = excluded.title, excerpt = excluded.excerpt, image_url = excluded.image_url`;
  }

  async findPublishedSince(date: Date): Promise<Article[]> {
    const rows = await this.prisma.article.findMany({
      where: { publishedAt: { gte: date } },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
    });
    return rows.map(toArticle);
  }

  async count(): Promise<IndexSize> {
    const [size] = await this.prisma.$queryRaw<IndexSize[]>`
      SELECT count(*)::int AS "articleCount", count(DISTINCT source_id)::int AS "sourceCount" FROM articles`;
    return size ?? { articleCount: 0, sourceCount: 0 };
  }
}
