import { AppLocale } from '../enum/locale.enum.js';

export const DEFAULT_LOCALE = AppLocale.EN;

export const SUPPORTED_LOCALES: readonly AppLocale[] = [
  AppLocale.EN,
  AppLocale.VI,
];

export const ACCEPT_LANGUAGE_HEADER = 'accept-language';
export const ACCEPT_LANGUAGE_HEADER_NAME = 'Accept-Language';
export const CONTENT_LANGUAGE_HEADER = 'Content-Language';
export const VARY_HEADER = 'Vary';

export const ACCEPT_LANGUAGE_QUALITY_DEFAULT = 1;
export const ACCEPT_LANGUAGE_QUALITY_MIN = 0;
export const ACCEPT_LANGUAGE_QUALITY_MAX = 1;
