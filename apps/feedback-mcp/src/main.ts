import { Logger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const port = Number(
    process.env.FEEDBACK_MCP_PORT ?? process.env.PORT ?? 3100,
  );
  await app.listen(port);
  logger.log(`feedback-mcp listening on http://localhost:${port}`);
}

void bootstrap();
