import {
  type MiddlewareConsumer,
  Module,
  type NestModule,
} from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  APP_FILTER,
  APP_GUARD,
  APP_INTERCEPTOR,
  RouterModule,
} from '@nestjs/core';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ERROR_RESPONSE } from './common/constant/error-response.constant.js';
import { API_ROUTE_PREFIX } from './common/constant/route-prefix.constant.js';
import { AllExceptionFilter } from './common/filter/all-exception.filter.js';
import { JwtAuthGuard } from './common/guard/jwt-auth.guard.js';
import { RbacGuard } from './common/guard/rbac.guard.js';
import { EN_TRANSLATIONS } from './common/i18n/en.translation.js';
import { HttpLoggingInterceptor } from './common/interceptor/http-logging.interceptor.js';
import { ResponseInterceptor } from './common/interceptor/response.interceptor.js';
import { noStoreCacheMiddleware } from './common/middleware/no-store-cache.middleware.js';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware.js';
import { type EnvConfig, validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
import { AuthController } from './modules/auth/auth.controller.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { RoleModule } from './modules/role/role.module.js';
import { UserModule } from './modules/user/user.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnv,
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnvConfig, true>) => ({
        errorMessage:
          EN_TRANSLATIONS[ERROR_RESPONSE.TOO_MANY_REQUESTS.messageKey],
        throttlers: [
          {
            ttl: configService.get('THROTTLE_TTL_MS', { infer: true }),
            limit: configService.get('THROTTLE_LIMIT', { infer: true }),
          },
        ],
      }),
    }),
    DatabaseModule.forRoot(),
    AuthModule,
    HealthModule,
    RoleModule,
    UserModule,
    RouterModule.register([
      {
        path: API_ROUTE_PREFIX.ADMIN,
        children: [UserModule, RoleModule],
      },
      {
        path: API_ROUTE_PREFIX.PUBLIC,
        children: [HealthModule],
      },
    ]),
  ],
  providers: [
    { provide: APP_FILTER, useClass: AllExceptionFilter },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
    { provide: APP_INTERCEPTOR, useClass: HttpLoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('{*path}');
    consumer.apply(noStoreCacheMiddleware).forRoutes(AuthController);
  }
}
