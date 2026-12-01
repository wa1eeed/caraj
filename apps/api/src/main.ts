import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AuthService } from './identity/auth.service';
import { makeContextMiddleware } from './identity/session-context';
import { loadConfig } from './config/config';

async function bootstrap(): Promise<void> {
  const cfg = loadConfig();
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn', 'log'] });
  app.setGlobalPrefix('api/v1');
  app.use(makeContextMiddleware(app.get(AuthService)));

  const doc = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().setTitle('CARAJ API').setDescription('كراج platform API').setVersion('1').build(),
  );
  SwaggerModule.setup('api/v1/docs', app, doc);

  await app.listen(cfg.port);
  Logger.log(`CARAJ API (gateway=${cfg.gatewayMode}) on http://localhost:${cfg.port}/api/v1`, 'Bootstrap');
}

void bootstrap();
