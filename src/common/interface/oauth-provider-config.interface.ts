import type { AUTH_COOKIE_SAME_SITE } from '../constant/auth.constant.js';

export type OAuthStateCookieSameSite =
  | typeof AUTH_COOKIE_SAME_SITE.LAX
  | typeof AUTH_COOKIE_SAME_SITE.NONE;

export interface OAuthProviderCredentials {
  readonly clientId: string;
  readonly clientSecret: string;
  readonly callbackUrl: string;
}

export interface OAuthStateCookieConfig {
  readonly name: string;
  readonly path: string;
  readonly sameSite: OAuthStateCookieSameSite;
  readonly secure: boolean;
  readonly domain?: string;
  readonly maxAgeMs: number;
}
