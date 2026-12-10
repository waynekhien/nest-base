import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-jwt';
import type { EnvConfig } from '../../config/env.validation.js';
import { JWT_REFRESH_STRATEGY } from '../constant/auth.constant.js';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import { ServerException } from '../exception/server.exception.js';
import type { VerifiedRefreshToken } from '../interface/verified-refresh-token.interface.js';
import {
  type CookieBearingRequest,
  extractRefreshTokenFromCookies,
} from '../util/auth-cookie.util.js';
import { isJwtRefreshPayload } from '../util/is-jwt-refresh-payload.util.js';

@Injectable()
export class JwtRefreshStrategy extends PassportStrategy(
  Strategy,
  JWT_REFRESH_STRATEGY,
) {
  private readonly refreshCookieName: string;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const refreshCookieName = configService.get('AUTH_COOKIE_NAME', {
      infer: true,
    });

    super({
      jwtFromRequest: (request: CookieBearingRequest) =>
        extractRefreshTokenFromCookies(request, refreshCookieName),
      ignoreExpiration: false,
      secretOrKey: configService.get('JWT_REFRESH_SECRET', { infer: true }),
      passReqToCallback: true,
    });

    this.refreshCookieName = refreshCookieName;
  }

  validate(
    request: CookieBearingRequest,
    payload: unknown,
  ): VerifiedRefreshToken {
    const rawRefreshToken = extractRefreshTokenFromCookies(
      request,
      this.refreshCookieName,
    );

    if (!isJwtRefreshPayload(payload) || rawRefreshToken === null) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_REFRESH_TOKEN,
      );
    }

    return {
      userId: payload.sub,
      tokenId: payload.jti,
      refreshToken: rawRefreshToken,
    };
  }
}
