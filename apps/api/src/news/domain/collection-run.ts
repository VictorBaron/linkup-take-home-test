import { randomUUID } from 'node:crypto';

const COLLECTION_INTERVAL_MS = 15 * 60_000;

export interface CollectionRunSnapshot {
  id: string;
  startedAt: Date;
  finishedAt: Date;
  failedFeedCount: number;
}

export class CollectionRun {
  private constructor(private readonly state: CollectionRunSnapshot) {}

  static finish(run: Omit<CollectionRunSnapshot, 'id'>): CollectionRun {
    return new CollectionRun({ id: randomUUID(), ...run });
  }

  static fromSnapshot(snapshot: CollectionRunSnapshot): CollectionRun {
    return new CollectionRun({ ...snapshot });
  }

  isOutdated(now: Date): boolean {
    return now.getTime() - this.state.finishedAt.getTime() >= COLLECTION_INTERVAL_MS;
  }

  toSnapshot(): CollectionRunSnapshot {
    return { ...this.state };
  }
}
