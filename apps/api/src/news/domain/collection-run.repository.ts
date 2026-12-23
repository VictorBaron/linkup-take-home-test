import type { CollectionRun } from './collection-run';

export abstract class CollectionRunRepository {
  abstract save(run: CollectionRun): Promise<void>;
  abstract findLatest(): Promise<CollectionRun | null>;
}
