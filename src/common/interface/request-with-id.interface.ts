import type { AppLocale } from '../enum/locale.enum.js';

export interface RequestWithId {
  requestId?: string;
  locale?: AppLocale;
  method?: string;
  originalUrl?: string;
  url?: string;
  headers?: Record<string, string | string[] | undefined>;
}
