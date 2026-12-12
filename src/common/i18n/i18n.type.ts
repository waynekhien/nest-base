import type { AppLocale } from '../enum/locale.enum.js';

export type TranslationParams = Readonly<Record<string, string | number>>;
export type TranslationDictionary = Readonly<Record<string, string>>;
export type TranslationKey = string;

export interface LocaleAwareRequest {
  locale?: AppLocale;
  headers?: Record<string, string | string[] | undefined>;
}
