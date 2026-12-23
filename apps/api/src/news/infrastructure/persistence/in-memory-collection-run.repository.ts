import type { CollectionRun } from '../../domain/collection-run';
import type { CollectionRunRepository } from '../../domain/collection-run.repository';

export class InMemoryCollectionRunRepository implements CollectionRunRepository {
  private readonly runs: CollectionRun[] = [];

  async save(run: CollectionRun): Promise<void> {
    this.runs.push(run);
  }

  async findLatest(): Promise<CollectionRun | null> {
    const finishedAt = (run: CollectionRun): number => run.toSnapshot().finishedAt.getTime();
    return this.runs.toSorted((a, b) => finishedAt(b) - finishedAt(a))[0] ?? null;
  }

  all(): CollectionRun[] {
    return [...this.runs];
  }
}
