import {
  ACCEPT_LANGUAGE_QUALITY_DEFAULT,
  ACCEPT_LANGUAGE_QUALITY_MAX,
  ACCEPT_LANGUAGE_QUALITY_MIN,
  DEFAULT_LOCALE,
  SUPPORTED_LOCALES,
} from '../constant/i18n.constant.js';
import type { AppLocale } from '../enum/locale.enum.js';

const QUALITY_PARAM_PREFIX = 'q=';
const LANGUAGE_TAG_SEPARATOR = '-';

interface ParsedLanguageEntry {
  baseLanguage: string;
  quality: number;
  order: number;
}

export function isSupportedLocale(value: string): value is AppLocale {
  return SUPPORTED_LOCALES.some((locale) => locale === value);
}

function parseQualityWeight(params: readonly string[]): number | null {
  for (const rawParam of params) {
    const normalizedParam = rawParam.trim().toLowerCase();
    if (!normalizedParam.startsWith(QUALITY_PARAM_PREFIX)) {
      continue;
    }

    const rawQuality = normalizedParam.slice(QUALITY_PARAM_PREFIX.length).trim();
    if (rawQuality.length === 0) {
      return null;
    }

    const parsedQuality = Number(rawQuality);
    const isValidQuality =
      Number.isFinite(parsedQuality) &&
      parsedQuality >= ACCEPT_LANGUAGE_QUALITY_MIN &&
      parsedQuality <= ACCEPT_LANGUAGE_QUALITY_MAX;

    return isValidQuality ? parsedQuality : null;
  }

  return ACCEPT_LANGUAGE_QUALITY_DEFAULT;
}

function parseLanguageEntry(
  rawEntry: string,
  order: number,
): ParsedLanguageEntry | null {
  const segments = rawEntry.split(';');
  const rawTag = segments[0]?.trim().toLowerCase() ?? '';
  if (rawTag.length === 0) {
    return null;
  }

  const quality = parseQualityWeight(segments.slice(1));
  if (quality === null || quality <= ACCEPT_LANGUAGE_QUALITY_MIN) {
    return null;
  }

  const baseLanguage = rawTag.split(LANGUAGE_TAG_SEPARATOR)[0]?.trim() ?? '';
  if (baseLanguage.length === 0) {
    return null;
  }

  return { baseLanguage, quality, order };
}

export function parseAcceptLanguage(
  headerValue: string | string[] | undefined,
): AppLocale {
  const combinedHeader = Array.isArray(headerValue)
    ? headerValue.join(',')
    : headerValue;

  if (!combinedHeader || combinedHeader.trim().length === 0) {
    return DEFAULT_LOCALE;
  }

  const entries = combinedHeader
    .split(',')
    .map((entry, index) => parseLanguageEntry(entry, index))
    .filter((entry): entry is ParsedLanguageEntry => entry !== null)
    .sort((left, right) => {
      if (right.quality !== left.quality) {
        return right.quality - left.quality;
      }

      return left.order - right.order;
    });

  for (const entry of entries) {
    if (isSupportedLocale(entry.baseLanguage)) {
      return entry.baseLanguage;
    }
  }

  return DEFAULT_LOCALE;
}
