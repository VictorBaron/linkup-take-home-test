import { apiErrorSchema } from '@repo/contracts';
import type { z } from 'zod';

interface RequestOptions<Schema extends z.ZodType> {
  path: string;
  schema: Schema;
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
}

export class ApiRequestError extends Error {
  readonly code: string;

  constructor({ code, message }: { code: string; message: string }) {
    super(message);
    this.name = 'ApiRequestError';
    this.code = code;
  }
}

const toRequestError = async (response: Response): Promise<ApiRequestError> => {
  const error = apiErrorSchema.safeParse(await response.json().catch(() => null));
  return new ApiRequestError(
    error.success ? error.data : { code: 'unknown_error', message: `Request failed (${response.status})` },
  );
};

export const request = async <Schema extends z.ZodType>({
  path,
  schema,
  method = 'GET',
  body,
}: RequestOptions<Schema>): Promise<z.infer<Schema>> => {
  const response = await fetch(new URL(`/v1${path}`, window.location.origin), {
    method,
    headers: body === undefined ? undefined : { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) throw await toRequestError(response);

  return schema.parse(await response.json());
};
