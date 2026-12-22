import { loadEnvFile } from '../src/shared/config/load-env-file';

const DEFAULT_URL = 'postgresql://app:app@localhost:5433/app';

export const developmentDatabaseUrl = (): string => {
  loadEnvFile();
  return process.env.DATABASE_URL ?? DEFAULT_URL;
};

export const testDatabaseUrl = (): string => {
  const url = new URL(developmentDatabaseUrl());
  url.pathname = `${url.pathname}_test`;
  return url.toString();
};
