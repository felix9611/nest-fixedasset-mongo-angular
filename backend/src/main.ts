import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import * as mongoose from 'mongoose'
import * as bodyParser from 'body-parser'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { ValidationPipe } from '@nestjs/common'

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { logger: ['log', 'error', 'warn', 'debug'] })
  app.enableCors({
    origin: '*',  // ✅ Allow all origins (or specify frontend URL)
    methods: 'GET,POST,DELETE,PATCH',
    allowedHeaders: 'Content-Type,Authorization'
  })

  const config = new DocumentBuilder()
  .setTitle('Fixedasset in angular')
  .setDescription('The fixedasset by nestjs and angular')
  .setVersion('1.0')
  .addBearerAuth()
  .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config)
  process.env.PRODENV ?? SwaggerModule.setup('api', app, documentFactory)
  process.env.PRODENV ?? mongoose.set('debug', true);
  app.use(bodyParser.json({ limit: '10mb' }));
  app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }))
  app.useGlobalPipes(new ValidationPipe({ whitelist: true }))
  await app.listen(process.env.PORT ?? 7350)
}
bootstrap();
