import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { DbHealthModule } from './db-health/db-health.module';
import { HealthModule } from './health/health.module';
import { PetsModule } from './pets/pets.module';
import { PrismaModule } from './prisma/prisma.module';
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
    PetsModule,
    UploadsModule,
  ],
})
export class AppModule {}
