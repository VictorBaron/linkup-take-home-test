import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';
import type { PagePosition } from '../../application/search-news.use-case';

const MAX_OFFSET = 10_000;

const positionSchema = z.object({
  asOf: z.iso.datetime().transform((date) => new Date(date)),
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
