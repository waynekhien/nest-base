import { Logger, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { ValidationError } from 'class-validator';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module.js';
import { PRODUCTION_ENVIRONMENT } from './common/constant/environment.constant.js';
import { ERROR_RESPONSE } from './common/constant/error-response.constant.js';
import {
  ACCEPT_LANGUAGE_HEADER_NAME,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
} from './common/constant/i18n.constant.js';
import {
  API_GLOBAL_PREFIX,
  SWAGGER_DOCS_PATH,
  SWAGGER_NO_CACHE_PATHS,
} from './common/constant/route-prefix.constant.js';
import { ServerException } from './common/exception/server.exception.js';
import { I18nService } from './common/i18n/i18n.service.js';
import { noStoreCacheMiddleware } from './common/middleware/no-store-cache.middleware.js';
import { formatValidationErrors } from './common/util/format-validation-errors.util.js';
import { parseCorsOrigins } from './common/util/parse-cors-origins.util.js';
import { parseTrustProxy } from './common/util/parse-trust-proxy.util.js';
import type { EnvConfig } from './config/env.validation.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const configService = app.get(ConfigService<EnvConfig, true>);
  const i18nService = app.get(I18nService);

  const nodeEnv = configService.get('NODE_ENV', { infer: true });
  const configuredSwaggerEnabled = configService.get('SWAGGER_ENABLED', {
    infer: true,
  });
  const isSwaggerEnabled =
    configuredSwaggerEnabled ?? nodeEnv !== PRODUCTION_ENVIRONMENT;

  const corsOrigins = configService.get('CORS_ORIGINS', { infer: true });
  const trustProxy = configService.get('TRUST_PROXY', { infer: true });
  const authCookieName = configService.get('AUTH_COOKIE_NAME', { infer: true });

  app.set('trust proxy', parseTrustProxy(trustProxy));

  app.use(
    helmet({
      contentSecurityPolicy: isSwaggerEnabled ? false : undefined,
    }),
  );
  app.use(cookieParser());
  app.enableCors({
    origin: parseCorsOrigins(corsOrigins),
    credentials: true,
  });
  app.setGlobalPrefix(API_GLOBAL_PREFIX);
  app.enableShutdownHooks();
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      exceptionFactory: (errors: ValidationError[]) =>
        ServerException.fromErrorResponse(
          ERROR_RESPONSE.REQUEST_PAYLOAD_VALIDATION_ERROR,
          {
            details: formatValidationErrors(
              errors,
              i18nService,
              i18nService.getCurrentLocale(),
            ),
          },
        ),
    }),
  );

  if (isSwaggerEnabled) {
    app.use([...SWAGGER_NO_CACHE_PATHS], noStoreCacheMiddleware);

    const swaggerDescription = [
      'Tài liệu API cho dự án NestJS Base.',
      '',
      `**Đa ngôn ngữ (i18n):** Hỗ trợ Tiếng Anh (\`${DEFAULT_LOCALE}\`, mặc định) và Tiếng Việt (\`vi\`) qua header \`${ACCEPT_LANGUAGE_HEADER_NAME}\` chuẩn RFC 7231 (ví dụ \`${ACCEPT_LANGUAGE_HEADER_NAME}: vi\` hoặc \`vi-VN,vi;q=0.9,en;q=0.8\`). Mọi phản hồi đều trả kèm header \`Content-Language\` và \`Vary: ${ACCEPT_LANGUAGE_HEADER_NAME}\`.`,
    ].join('\n');

    const swaggerConfig = new DocumentBuilder()
      .setTitle('Nest Base API')
      .setDescription(swaggerDescription)
      .setVersion('1.0')
      .addGlobalParameters({
        in: 'header',
        name: ACCEPT_LANGUAGE_HEADER_NAME,
        required: false,
        description: `Ngôn ngữ phản hồi mong muốn theo chuẩn RFC 7231 (hỗ trợ ${SUPPORTED_LOCALES.join(', ')}, mặc định ${DEFAULT_LOCALE}).`,
        schema: {
          type: 'string',
          enum: [...SUPPORTED_LOCALES],
          default: DEFAULT_LOCALE,
        },
      })
      .addBearerAuth()
      .addCookieAuth(undefined, {
        type: 'apiKey',
        in: 'cookie',
        name: authCookieName,
        description: 'HttpOnly refresh token cookie',
      })
      .build();

    const document = SwaggerModule.createDocument(app, swaggerConfig);
    SwaggerModule.setup(SWAGGER_DOCS_PATH, app, document, {
      swaggerOptions: {
        persistAuthorization: true,
      },
    });
  }

  const port = configService.get('PORT', { infer: true });
  await app.listen(port);

  const logger = new Logger('Bootstrap');
  logger.log(
    `Server is running on http://localhost:${port}/${API_GLOBAL_PREFIX}`,
  );

  if (isSwaggerEnabled) {
    logger.log(
      `Swagger UI is available at http://localhost:${port}/${SWAGGER_DOCS_PATH}`,
    );
  }
}
await bootstrap();
