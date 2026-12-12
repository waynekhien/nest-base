import {
  ACCEPT_LANGUAGE_HEADER_NAME,
  CONTENT_LANGUAGE_HEADER,
  VARY_HEADER,
} from '../constant/i18n.constant.js';
import type { AppLocale } from '../enum/locale.enum.js';

export interface ResponseWithLocaleHeaders {
  headersSent?: boolean;
  getHeader?(name: string): string | number | string[] | undefined;
  setHeader?(name: string, value: string): void;
  vary?(field: string): unknown;
}

function appendVaryAcceptLanguage(response: ResponseWithLocaleHeaders): void {
  if (typeof response.vary === 'function') {
    response.vary(ACCEPT_LANGUAGE_HEADER_NAME);
    return;
  }

  if (typeof response.setHeader !== 'function') {
    return;
  }

  const existingVary = response.getHeader?.(VARY_HEADER);
  const existingValues = Array.isArray(existingVary)
    ? existingVary.flatMap((entry) => entry.split(','))
    : typeof existingVary === 'string'
      ? existingVary.split(',')
      : [];

  const normalizedValues = existingValues
    .map((entry) => entry.trim())
    .filter((entry) => entry.length > 0);

  const alreadyIncluded = normalizedValues.some(
    (entry) =>
      entry.toLowerCase() === ACCEPT_LANGUAGE_HEADER_NAME.toLowerCase(),
  );

  if (alreadyIncluded) {
    return;
  }

  const mergedVary = [...normalizedValues, ACCEPT_LANGUAGE_HEADER_NAME].join(
    ', ',
  );
  response.setHeader(VARY_HEADER, mergedVary);
}

export function applyLocaleResponseHeaders(
  response: ResponseWithLocaleHeaders,
  locale: AppLocale,
): void {
  if (response.headersSent) {
    return;
  }

  if (typeof response.setHeader === 'function') {
    response.setHeader(CONTENT_LANGUAGE_HEADER, locale);
  }

  appendVaryAcceptLanguage(response);
}
