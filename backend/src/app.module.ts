import { Module } from '@nestjs/common';
import { DbHealthModule } from './db-health/db-health.module';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [HealthModule, PrismaModule, DbHealthModule],
})
export class AppModule {}
