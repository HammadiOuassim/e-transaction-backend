import './polyfill';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from './services/app-config/configuration';
import { AppLoggerService } from './logger/services/app-logger/app-logger.service';
import { json } from 'body-parser';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  /*
    Required to be executed before async storage middleware
    and not loose context on POST requests
   */
  app.use(json());

  app.use(helmet());

  const configService = app.get(ConfigService<AppConfig, true>);
  app.enableCors({
    origin: configService.get('corsOrigins', { infer: true }),
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.enableShutdownHooks();

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
    }),
  );

  const logger = app.get(AppLoggerService);
  app.useLogger(logger);

  // API docs
  const config = new DocumentBuilder()
    .setTitle('Mini Payment Operations Dashboard API')
    .setDescription(
      'Transaction management platform: customers, wallet balances, transaction approvals, and audit logs. ' +
        'Authenticate via **Authorize** with a JWT from `POST /user/login`.',
    )
    .setVersion('1.0')
    .addTag('user', 'Registration, login, JWT authentication')
    .addTag('customers', 'Customer CRUD, wallet balance, customer-scoped audit logs')
    .addTag('transactions', 'Create, list, approve, and reject wallet transactions')
    .addTag('audit-logs', 'Global paginated activity logs (login, customers, transactions)')
    .addTag('health', 'Service health checks')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document);

  const port = process.env.PORT || 3000;

  await app.listen(port, '0.0.0.0');

  logger.log(`App started on http://localhost:${port}`);
}

bootstrap();
