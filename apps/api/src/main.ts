import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import {telemetry} from './telemetry';
import { AppModule } from './app.module';
async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(telemetry);
  app.setGlobalPrefix('api/v1');
  app.enableCors({ origin: process.env.WEB_ORIGIN || 'http://localhost:3000' });
  app.enableShutdownHooks();
  await app.listen(Number(process.env.PORT || 3001));
}
void bootstrap();
