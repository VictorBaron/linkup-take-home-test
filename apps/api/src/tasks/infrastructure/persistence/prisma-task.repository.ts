import { Injectable } from '@nestjs/common';
import type { Prisma } from '../../../generated/prisma/client';
import { PrismaService } from '../../../shared/prisma/prisma.service';
import { Task } from '../../domain/task';
import type { TaskFilter, TaskRepository } from '../../domain/task.repository';

const toWhere = ({ status }: TaskFilter): Prisma.TaskWhereInput => {
  if (!status) return {};
  return { completedAt: status === 'completed' ? { not: null } : null };
};

@Injectable()
export class PrismaTaskRepository implements TaskRepository {
  constructor(private readonly prisma: PrismaService) {}

  async save(task: Task): Promise<void> {
    const { id, ...fields } = task.toSnapshot();
    await this.prisma.task.upsert({ where: { id }, create: { id, ...fields }, update: fields });
  }

  async findById(id: string): Promise<Task | null> {
    const row = await this.prisma.task.findUnique({ where: { id } });
    return row ? Task.fromSnapshot(row) : null;
  }

  async findAll(filter: TaskFilter): Promise<Task[]> {
    const rows = await this.prisma.task.findMany({ where: toWhere(filter), orderBy: { createdAt: 'desc' } });
    return rows.map(Task.fromSnapshot);
  }
}
