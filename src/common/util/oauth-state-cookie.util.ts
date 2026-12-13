import type { ConfigService } from '@nestjs/config';
import type { CookieOptions, Response } from 'express';
import type { EnvConfig } from '../../config/env.validation.js';
import { AUTH_COOKIE_SAME_SITE } from '../constant/auth.constant.js';
import { PRODUCTION_ENVIRONMENT } from '../constant/environment.constant.js';
import {
  OAUTH_COOKIE_PATH,
  OAUTH_STATE_TTL_SECONDS,
} from '../constant/oauth.constant.js';
import type {
  OAuthStateCookieConfig,
  OAuthStateCookieSameSite,
} from '../interface/oauth-provider-config.interface.js';
import {
  type CookieBearingRequest,
  extractRefreshTokenFromCookies,
} from './auth-cookie.util.js';

const MILLISECONDS_PER_SECOND = 1000;

function resolveOAuthStateSameSite(
  configuredSameSite: string,
): OAuthStateCookieSameSite {
  if (configuredSameSite === AUTH_COOKIE_SAME_SITE.NONE) {
    return AUTH_COOKIE_SAME_SITE.NONE;
  }

  // SameSite=Strict chặn trình duyệt gửi cookie trên cross-site top-level GET redirect từ OAuth provider
  return AUTH_COOKIE_SAME_SITE.LAX;
}

export function resolveOAuthStateCookieConfig(
  configService: ConfigService<EnvConfig, true>,
): OAuthStateCookieConfig {
  const nodeEnv = configService.get('NODE_ENV', { infer: true });
  const name = configService.get('OAUTH_STATE_COOKIE_NAME', { infer: true });
  const configuredSameSite = configService.get('AUTH_COOKIE_SAME_SITE', {
    infer: true,
  });
  const configuredSecure = configService.get('AUTH_COOKIE_SECURE', {
    infer: true,
  });
  const domain = configService.get('AUTH_COOKIE_DOMAIN', { infer: true });

  return {
    name,
    path: OAUTH_COOKIE_PATH,
    sameSite: resolveOAuthStateSameSite(configuredSameSite),
    secure: configuredSecure ?? nodeEnv === PRODUCTION_ENVIRONMENT,
    ...(domain !== undefined ? { domain } : {}),
    maxAgeMs: OAUTH_STATE_TTL_SECONDS * MILLISECONDS_PER_SECOND,
  };
}

export function buildClearOAuthStateCookieOptions(
  cookieConfig: OAuthStateCookieConfig,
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

export function setOAuthStateCookie(
  response: Response,
  cookieConfig: OAuthStateCookieConfig,
  signedStateToken: string,
): void {
  const expires = new Date(Date.now() + cookieConfig.maxAgeMs);

  response.cookie(cookieConfig.name, signedStateToken, {
    ...buildClearOAuthStateCookieOptions(cookieConfig),
    expires,
    maxAge: cookieConfig.maxAgeMs,
  });
}

export function clearOAuthStateCookie(
  response: Response,
  cookieConfig: OAuthStateCookieConfig,
): void {
  response.clearCookie(
    cookieConfig.name,
    buildClearOAuthStateCookieOptions(cookieConfig),
  );
}

export function extractOAuthStateFromCookies(
  request: CookieBearingRequest | undefined,
  cookieName: string,
): string | null {
  return extractRefreshTokenFromCookies(request, cookieName);
}
