import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const ENV_FILE = resolve(process.cwd(), '../../.env');

export const loadEnvFile = (): void => {
  if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);
};
