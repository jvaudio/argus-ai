import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { resolveEnvFilePaths } from './env-file-paths';
import { FeedbackModule } from './feedback/feedback.module';
import { DispatchJobEntity } from './feedback/entities/dispatch-job.entity';
import { FeedbackEventEntity } from './feedback/entities/feedback-event.entity';
import { FeedbackItemEntity } from './feedback/entities/feedback-item.entity';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePaths(),
    }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const databaseUrl = configService.get<string>('DATABASE_URL');

        if (!databaseUrl) {
          throw new Error('DATABASE_URL must be set to bootstrap feedback-api');
        }

        return {
          type: 'postgres' as const,
          url: databaseUrl,
          ssl:
            configService.get<string>('DATABASE_SSL') === 'true'
              ? { rejectUnauthorized: false }
              : false,
          entities: [
            FeedbackItemEntity,
            FeedbackEventEntity,
            DispatchJobEntity,
          ],
          synchronize:
            configService.get<string>('DATABASE_SYNCHRONIZE') === 'true',
          logging: configService.get<string>('DATABASE_LOGGING') === 'true',
        };
      },
    }),
    FeedbackModule,
    HealthModule,
  ],
})
export class AppModule {}
