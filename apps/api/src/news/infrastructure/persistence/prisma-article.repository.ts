import { Injectable, Logger } from '@nestjs/common';
import { z } from 'zod';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import type { Article } from '../../domain/article';
import type { ArticleRepository, IndexSize } from '../../domain/article.repository';
import { toArticle } from './article.mapper';

const LOGGED_URL_LENGTH = 200;

// SQLSTATE classes 22 (invalid data) and 54 (too large): the article is at fault, not the database.
const refusedDataSchema = z.object({
  meta: z.object({
    driverAdapterError: z.object({
      cause: z.object({ originalCode: z.string().regex(/^(22|54)/), originalMessage: z.string() }),
    }),
  }),
});

const findRefusal = (error: unknown): string | null =>
  refusedDataSchema.safeParse(error).data?.meta.driverAdapterError.cause.originalMessage ?? null;

@Injectable()
export class PrismaArticleRepository implements ArticleRepository {
  private readonly logger = new Logger(PrismaArticleRepository.name);

  constructor(private readonly prisma: PrismaService) {}

  async saveAll(articles: Article[]): Promise<void> {
    try {
      await this.insert(articles);
    } catch (error) {
      const refusal = findRefusal(error);
      if (!refusal) throw error;
      await this.saveWithoutRefused({ articles, refusal });
    }
  }

  // Halving finds the refused article in a few queries, instead of one query per article.
  private async saveWithoutRefused({ articles, refusal }: { articles: Article[]; refusal: string }): Promise<void> {
    const [first, ...others] = articles;
    if (first && others.length === 0) {
      this.logger.warn(`Skipped ${first.toSnapshot().url.slice(0, LOGGED_URL_LENGTH)}: ${refusal}`);
      return;
    }
    const middle = Math.ceil(articles.length / 2);
    await this.saveAll(articles.slice(0, middle));
    await this.saveAll(articles.slice(middle));
  }

  // One statement for the whole batch: a Prisma upsert per article would mean over a thousand queries per collection.
  private async insert(articles: Article[]): Promise<void> {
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
