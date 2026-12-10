import { type ExecutionContext, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthGuard } from '@nestjs/passport';
import type { Response } from 'express';
import type { EnvConfig } from '../../config/env.validation.js';
import { JWT_REFRESH_STRATEGY } from '../constant/auth.constant.js';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import type { AuthCookieConfig } from '../interface/auth-cookie-config.interface.js';
import type { VerifiedRefreshToken } from '../interface/verified-refresh-token.interface.js';
import {
  clearRefreshTokenCookie,
  type CookieBearingRequest,
  extractRefreshTokenFromCookies,
  resolveAuthCookieConfig,
} from '../util/auth-cookie.util.js';
import { resolvePassportUser } from '../util/resolve-passport-user.util.js';

@Injectable()
export class JwtRefreshGuard extends AuthGuard(JWT_REFRESH_STRATEGY) {
  private readonly authCookieConfig: AuthCookieConfig;

  constructor(configService: ConfigService<EnvConfig, true>) {
    super();
    this.authCookieConfig = resolveAuthCookieConfig(configService);
  }

  override handleRequest<TUser = VerifiedRefreshToken>(
    error: unknown,
    user: TUser | false | null | undefined,
    _info: unknown,
    context: ExecutionContext,
  ): TUser {
    if (error || !user) {
      const httpContext = context.switchToHttp();
      const request = httpContext.getRequest<CookieBearingRequest>();
      const response = httpContext.getResponse<Response>();

      if (
        extractRefreshTokenFromCookies(request, this.authCookieConfig.name) !==
        null
      ) {
        clearRefreshTokenCookie(response, this.authCookieConfig);
      }
    }

    return resolvePassportUser(
      error,
      user,
      ERROR_RESPONSE.INVALID_REFRESH_TOKEN,
    );
  }
}
