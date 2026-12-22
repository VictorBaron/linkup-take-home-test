import { Global, Module } from '@nestjs/common';
import { readEnv } from '../config/env';
import { PrismaService } from './prisma.service';

@Global()
@Module({
  providers: [{ provide: PrismaService, useFactory: () => new PrismaService({ databaseUrl: readEnv().DATABASE_URL }) }],
  exports: [PrismaService],
})
export class PrismaModule {}
