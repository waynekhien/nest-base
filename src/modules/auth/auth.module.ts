import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule, type JwtModuleOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JWT_ACCESS_STRATEGY } from '../../common/constant/auth.constant.js';
import { OAuthAccount } from '../../common/entity/oauth-account.entity.js';
import { OAuthExchangeCode } from '../../common/entity/oauth-exchange-code.entity.js';
import { RefreshToken } from '../../common/entity/refresh-token.entity.js';
import { OAuthCallbackExceptionFilter } from '../../common/filter/oauth-callback-exception.filter.js';
import { CookieCsrfGuard } from '../../common/guard/cookie-csrf.guard.js';
import { JwtRefreshGuard } from '../../common/guard/jwt-refresh.guard.js';
import { JwtAccessStrategy } from '../../common/strategy/jwt-access.strategy.js';
import { JwtRefreshStrategy } from '../../common/strategy/jwt-refresh.strategy.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { UserModule } from '../user/user.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { GitHubOAuthClient } from './github-oauth.client.js';
import { GoogleOAuthClient } from './google-oauth.client.js';
import { OAuthProviderService } from './oauth-provider.service.js';
import { OAuthController } from './oauth.controller.js';
import { OAuthService } from './oauth.service.js';

@Module({
  imports: [
    UserModule,
    PassportModule.register({ defaultStrategy: JWT_ACCESS_STRATEGY }),
    TypeOrmModule.forFeature([RefreshToken, OAuthAccount, OAuthExchangeCode]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (
        configService: ConfigService<EnvConfig, true>,
      ): JwtModuleOptions => ({
        secret: configService.get('JWT_ACCESS_SECRET', { infer: true }),
        signOptions: {
          expiresIn: configService.get('JWT_ACCESS_EXPIRES_IN', {
            infer: true,
          }),
        },
      }),
    }),
  ],
  controllers: [AuthController, OAuthController],
  providers: [
    AuthService,
    OAuthService,
    GoogleOAuthClient,
    GitHubOAuthClient,
    OAuthProviderService,
    OAuthCallbackExceptionFilter,
    JwtAccessStrategy,
    JwtRefreshStrategy,
    CookieCsrfGuard,
    JwtRefreshGuard,
  ],
  exports: [AuthService, PassportModule],
})
export class AuthModule {}
