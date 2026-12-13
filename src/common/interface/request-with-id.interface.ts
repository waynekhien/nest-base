import type { AppLocale } from '../enum/locale.enum.js';
import type { OAuthIntent } from '../enum/oauth-intent.enum.js';

export interface RequestWithId {
  requestId?: string;
  locale?: AppLocale;
  oauthIntent?: OAuthIntent;
  method?: string;
  originalUrl?: string;
  url?: string;
  params?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}
