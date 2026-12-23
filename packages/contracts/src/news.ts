import { z } from 'zod';

export const sourceSchema = z.object({
  id: z.string(),
  name: z.string(),
});

export const sourceListSchema = z.array(sourceSchema);

export const indexStatusSchema = z.object({
  isCollecting: z.boolean(),
  articleCount: z.int().nonnegative(),
  sourceCount: z.int().nonnegative(),
  lastCollectedAt: z.iso.datetime().nullable(),
});

export type SourceDto = z.infer<typeof sourceSchema>;
export type IndexStatusDto = z.infer<typeof indexStatusSchema>;
