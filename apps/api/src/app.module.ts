import { Module } from '@nestjs/common';
import { HealthController } from './health/health.controller';
import { NewsModule } from './news/news.module';
import { PrismaModule } from './shared/prisma/prisma.module';

@Module({
  imports: [PrismaModule, NewsModule],
  controllers: [HealthController],
})
export class AppModule {}
