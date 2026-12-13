import type { AppLocale } from '../enum/locale.enum.js';
import type { OAuthIntent } from '../enum/oauth-intent.enum.js';

export interface RequestWithId {
  requestId?: string;
  locale?: AppLocale;
  oauthIntent?: OAuthIntent;
  oauthFrontendCallbackUrl?: string;
  method?: string;
  originalUrl?: string;
  url?: string;
  params?: Record<string, string | string[] | undefined>;
  query?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
}
