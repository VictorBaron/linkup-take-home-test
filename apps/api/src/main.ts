import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { configureApp } from './configure-app';
import { readEnv } from './shared/config/env';
import { loadEnvFile } from './shared/config/load-env-file';

const bootstrap = async (): Promise<void> => {
  loadEnvFile();
  const { API_PORT } = readEnv();
  const app = configureApp(await NestFactory.create(AppModule));
  await app.listen(API_PORT);
};

void bootstrap();
