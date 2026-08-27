import { Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { GrowthRecordsController } from './growth-records.controller';
import { GrowthRecordsService } from './growth-records.service';

@Module({
  imports: [PrismaModule],
  controllers: [GrowthRecordsController],
  providers: [GrowthRecordsService],
})
export class GrowthRecordsModule {}
