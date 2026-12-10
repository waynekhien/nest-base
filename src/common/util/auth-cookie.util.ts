import type { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import type { EnvConfig } from '../../config/env.validation.js';
import { AUTH_COOKIE_PATH } from '../constant/auth.constant.js';
import { PRODUCTION_ENVIRONMENT } from '../constant/environment.constant.js';
import type { AuthCookieConfig } from '../interface/auth-cookie-config.interface.js';

export interface CookieBearingRequest {
  cookies?: unknown;
}

function isCookieMap(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function resolveAuthCookieConfig(
  configService: ConfigService<EnvConfig, true>,
): AuthCookieConfig {
  const nodeEnv = configService.get('NODE_ENV', { infer: true });
  const name = configService.get('AUTH_COOKIE_NAME', { infer: true });
  const sameSite = configService.get('AUTH_COOKIE_SAME_SITE', { infer: true });
  const configuredSecure = configService.get('AUTH_COOKIE_SECURE', {
    infer: true,
  });
  const domain = configService.get('AUTH_COOKIE_DOMAIN', { infer: true });

  return {
    name,
    path: AUTH_COOKIE_PATH,
    sameSite,
    secure: configuredSecure ?? nodeEnv === PRODUCTION_ENVIRONMENT,
    ...(domain !== undefined ? { domain } : {}),
  };
}

export function buildClearRefreshTokenCookieOptions(
  cookieConfig: AuthCookieConfig,
): CookieOptions {
  return {
    httpOnly: true,
    secure: cookieConfig.secure,
    sameSite: cookieConfig.sameSite,
    path: cookieConfig.path,
    ...(cookieConfig.domain !== undefined
      ? { domain: cookieConfig.domain }
      : {}),
  };
}

export function buildRefreshTokenCookieOptions(
  cookieConfig: AuthCookieConfig,
  expiresAt: Date,
): CookieOptions {
  return {
    ...buildClearRefreshTokenCookieOptions(cookieConfig),
    expires: expiresAt,
    maxAge: Math.max(0, expiresAt.getTime() - Date.now()),
  };
}

export function setRefreshTokenCookie(
  response: Response,
  cookieConfig: AuthCookieConfig,
  refreshToken: string,
  expiresAt: Date,
): void {
  response.cookie(
    cookieConfig.name,
    refreshToken,
    buildRefreshTokenCookieOptions(cookieConfig, expiresAt),
  );
}

export function clearRefreshTokenCookie(
  response: Response,
  cookieConfig: AuthCookieConfig,
): void {
  response.clearCookie(
    cookieConfig.name,
    buildClearRefreshTokenCookieOptions(cookieConfig),
  );
}

export function extractRefreshTokenFromCookies(
  request: CookieBearingRequest | undefined,
  cookieName: string,
): string | null {
  if (!request || !isCookieMap(request.cookies)) {
    return null;
  }

  const rawToken = request.cookies[cookieName];

  if (typeof rawToken !== 'string') {
    return null;
  }

  const trimmedToken = rawToken.trim();
  return trimmedToken.length > 0 ? trimmedToken : null;
}
