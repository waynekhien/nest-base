import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import {
  APP_FILTER,
  APP_GUARD,
  APP_INTERCEPTOR,
  RouterModule,
} from '@nestjs/core';
import { API_ROUTE_PREFIX } from './common/constant/route-prefix.constant.js';
import { AllExceptionFilter } from './common/filter/all-exception.filter.js';
import { JwtAuthGuard } from './common/guard/jwt-auth.guard.js';
import { RbacGuard } from './common/guard/rbac.guard.js';
import { ResponseInterceptor } from './common/interceptor/response.interceptor.js';
import { validateEnv } from './config/env.validation.js';
import { DatabaseModule } from './database/database.module.js';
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
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RbacGuard },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
