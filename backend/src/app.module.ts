import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GrowthRecordsModule } from './growth-records/growth-records.module';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { AlbumModule } from './album/album.module';
import { DbHealthModule } from './db-health/db-health.module';
import { HealthModule } from './health/health.module';
import { PetsModule } from './pets/pets.module';
import { PrismaModule } from './prisma/prisma.module';
import { TimelineModule } from './timeline/timeline.module';
import { UploadsModule } from './uploads/uploads.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    HealthModule,
    PrismaModule,
    DbHealthModule,
    UsersModule,
    AuthModule,
    AlbumModule,
    GrowthRecordsModule,
    PetsModule,
    UploadsModule,
    TimelineModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
