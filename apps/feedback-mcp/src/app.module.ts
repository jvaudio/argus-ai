import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { DispatchController } from './dispatch/dispatch.controller';
import { DispatchService } from './dispatch/dispatch.service';
import { resolveEnvFilePaths } from './env-file-paths';
import { HealthController } from './health/health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: resolveEnvFilePaths(),
    }),
  ],
  controllers: [DispatchController, HealthController],
  providers: [DispatchService],
})
export class AppModule {}
