import { Injectable } from '@nestjs/common';
import {
  ACCEPT_LANGUAGE_HEADER,
  DEFAULT_LOCALE,
} from '../constant/i18n.constant.js';
import { AppLocale } from '../enum/locale.enum.js';
import {
  isSupportedLocale,
  parseAcceptLanguage,
} from '../util/parse-accept-language.util.js';
import { EN_TRANSLATIONS } from './en.translation.js';
import { getLocaleFromContext } from './i18n.context.js';
import type {
  LocaleAwareRequest,
  TranslationDictionary,
  TranslationKey,
  TranslationParams,
} from './i18n.type.js';
import { VI_TRANSLATIONS } from './vi.translation.js';

const INTERPOLATION_TOKEN_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

const TRANSLATION_DICTIONARIES: Record<AppLocale, TranslationDictionary> = {
  [AppLocale.EN]: EN_TRANSLATIONS,
  [AppLocale.VI]: VI_TRANSLATIONS,
};

function interpolateTemplate(
  template: string,
  params?: TranslationParams,
): string {
  if (!params) {
    return template;
  }

  return template.replace(
    INTERPOLATION_TOKEN_PATTERN,
    (fullMatch, paramName: string) => {
      if (!Object.hasOwn(params, paramName)) {
        return fullMatch;
      }

      return String(params[paramName]);
    },
  );
}

@Injectable()
export class I18nService {
  private readonly dictionaries: Record<AppLocale, TranslationDictionary> =
    TRANSLATION_DICTIONARIES;

  getCurrentLocale(): AppLocale {
    return getLocaleFromContext() ?? DEFAULT_LOCALE;
  }

  resolveRequestLocale(request?: LocaleAwareRequest): AppLocale {
    if (request?.locale && isSupportedLocale(request.locale)) {
      return request.locale;
    }

    const contextLocale = getLocaleFromContext();
    if (contextLocale) {
      return contextLocale;
    }

    return parseAcceptLanguage(request?.headers?.[ACCEPT_LANGUAGE_HEADER]);
  }

  isTranslationKey(value: string): value is TranslationKey {
    return Object.hasOwn(this.dictionaries[DEFAULT_LOCALE], value);
  }

  translate(
    key: TranslationKey,
    locale?: AppLocale,
    params?: TranslationParams,
  ): string {
    const targetLocale = locale ?? this.getCurrentLocale();
    const template =
      this.dictionaries[targetLocale][key] ??
      this.dictionaries[DEFAULT_LOCALE][key];

    return interpolateTemplate(template, params);
  }
}
