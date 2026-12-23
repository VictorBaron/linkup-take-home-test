import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { CollectionRun } from '../../domain/collection-run';
import type { CollectionRunRepository } from '../../domain/collection-run.repository';

@Injectable()
export class PrismaCollectionRunRepository implements CollectionRunRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(run: CollectionRun): Promise<void> {
    await this.prisma.collectionRun.create({ data: run.toSnapshot() });
  }

  async findLatest(): Promise<CollectionRun | null> {
    const row = await this.prisma.collectionRun.findFirst({ orderBy: { finishedAt: 'desc' } });
    return row ? CollectionRun.fromSnapshot(row) : null;
  }
}
