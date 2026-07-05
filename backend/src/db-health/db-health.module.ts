import { Module } from '@nestjs/common';
import { DbHealthController } from './db-health.controller';

@Module({
  controllers: [DbHealthController],
})
export class DbHealthModule {}
