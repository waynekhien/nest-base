import type { AppLocale } from '../enum/locale.enum.js';
import type { EN_TRANSLATIONS } from './en.translation.js';

export type TranslationKey = keyof typeof EN_TRANSLATIONS;
export type TranslationParams = Readonly<Record<string, string | number>>;
export type TranslationDictionary = Readonly<Record<TranslationKey, string>>;

export interface LocaleAwareRequest {
  locale?: AppLocale;
  headers?: Record<string, string | string[] | undefined>;
}
