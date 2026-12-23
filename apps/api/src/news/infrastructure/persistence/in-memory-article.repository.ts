import { Article, type ArticleSnapshot } from '../../domain/article';
import type { ArticleRepository, IndexSize } from '../../domain/article.repository';

export class InMemoryArticleRepository implements ArticleRepository {
  private readonly snapshots = new Map<string, ArticleSnapshot>();

  async saveAll(articles: Article[]): Promise<void> {
    for (const article of articles) {
      const snapshot = article.toSnapshot();
      const { title, excerpt, imageUrl } = snapshot;
      const known = this.snapshots.get(snapshot.url);
      this.snapshots.set(snapshot.url, known ? { ...known, title, excerpt, imageUrl } : snapshot);
    }
  }

  async findPublishedSince(date: Date): Promise<Article[]> {
    return this.all()
      .filter((article) => article.toSnapshot().publishedAt >= date)
      .toSorted((a, b) => b.toSnapshot().publishedAt.getTime() - a.toSnapshot().publishedAt.getTime());
  }

  async count(): Promise<IndexSize> {
    const sources = new Set([...this.snapshots.values()].map(({ sourceId }) => sourceId));
    return { articleCount: this.snapshots.size, sourceCount: sources.size };
  }

  all(): Article[] {
    return [...this.snapshots.values()].map(Article.fromSnapshot);
  }
}
