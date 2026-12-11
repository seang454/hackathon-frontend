import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api/v1');
  const origins = (process.env.WFC_CORS_ORIGINS ?? 'http://localhost:3000,http://127.0.0.1:3000').split(',');
  app.enableCors({ origin: origins, methods: ['GET'] });
  const port = Number(process.env.API_PORT ?? 4000);
  await app.listen(port);
  console.log(`Weather Forecast Cambodia API on http://localhost:${port}/api/v1`);
}
bootstrap();
