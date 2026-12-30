import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import type { PagePosition } from '../../application/search-news.use-case';

const MAX_OFFSET = 10_000;
// Any date before the project works: PostgreSQL only refuses impossible ones, such as the year 0.
const EARLIEST_SEARCH = new Date('2020-01-01T00:00:00.000Z');

const positionSchema = z.object({
  asOf: z.iso
    .datetime()
    .transform((date) => new Date(date))
    .pipe(z.date().min(EARLIEST_SEARCH)),
  offset: z.int().nonnegative().max(MAX_OFFSET),
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

export const encodeCursor = (position: PagePosition): string =>
  Buffer.from(JSON.stringify(position)).toString('base64url');

export const decodeCursor = (cursor: string): PagePosition => {
  const position = positionSchema.safeParse(parseJson(Buffer.from(cursor, 'base64url').toString()));
  if (!position.success) throw new BadRequestException('cursor: Invalid cursor');
  return position.data;
};
