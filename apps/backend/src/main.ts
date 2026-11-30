import { randomUUID } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module.js';
import { createAppRuntime } from './infrastructure/bootstrap/app-runtime.js';
import { loadConfiguration } from './infrastructure/config/configuration.js';
import { createSwaggerDocument } from './infrastructure/config/swagger.config.js';

export async function bootstrap(): Promise<void> {
  const config = loadConfiguration();
  const runtime = await createAppRuntime(config);
  const app = await NestFactory.create(AppModule.forRoot(runtime), { logger: false });
  const document = createSwaggerDocument(app);
  SwaggerModule.setup('docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
      tagsSorter: 'alpha',
      operationsSorter: 'alpha',
    },
  });
  app.enableShutdownHooks();
  await app.listen(config.APP_PORT);
  runtime.logger.info({
    eventType: 'nest.application.started',
    correlationId: randomUUID(),
    payload: { port: config.APP_PORT },
  });
}

const invokedDirectly =
  process.argv[1]?.endsWith('main.ts') === true || process.argv[1]?.endsWith('main.js') === true;

if (invokedDirectly) {
  void bootstrap();
}
