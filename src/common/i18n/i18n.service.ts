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
import { getLocaleFromContext } from './i18n.context.js';
import type {
  LocaleAwareRequest,
  TranslationDictionary,
  TranslationKey,
  TranslationParams,
} from './i18n.type.js';

const INTERPOLATION_TOKEN_PATTERN = /\{([a-zA-Z0-9_]+)\}/g;

const EMPTY_TRANSLATION_DICTIONARIES: Record<AppLocale, TranslationDictionary> =
  {
    [AppLocale.EN]: {},
    [AppLocale.VI]: {},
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
    EMPTY_TRANSLATION_DICTIONARIES;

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
    const targetDictionary = this.dictionaries[targetLocale];
    const fallbackDictionary = this.dictionaries[DEFAULT_LOCALE];

    const template = Object.hasOwn(targetDictionary, key)
      ? targetDictionary[key]
      : Object.hasOwn(fallbackDictionary, key)
        ? fallbackDictionary[key]
        : key;

    return interpolateTemplate(template, params);
  }
}
