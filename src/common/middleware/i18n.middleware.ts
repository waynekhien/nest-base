import { Injectable, type NestMiddleware } from '@nestjs/common';
import {
  ACCEPT_LANGUAGE_HEADER,
  CONTENT_LANGUAGE_HEADER,
  VARY_ACCEPT_LANGUAGE_VALUE,
  VARY_HEADER,
} from '../constant/i18n.constant.js';
import { runWithLocale } from '../i18n/i18n.context.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';
import { parseAcceptLanguage } from '../util/parse-accept-language.util.js';

interface ResponseWithLocaleHeaders {
  getHeader?(name: string): string | number | string[] | undefined;
  setHeader(name: string, value: string): void;
  vary?(field: string): unknown;
}

function appendVaryAcceptLanguage(response: ResponseWithLocaleHeaders): void {
  if (typeof response.vary === 'function') {
    response.vary(VARY_ACCEPT_LANGUAGE_VALUE);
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
      entry.toLowerCase() === VARY_ACCEPT_LANGUAGE_VALUE.toLowerCase(),
  );

  if (alreadyIncluded) {
    return;
  }

  const mergedVary = [...normalizedValues, VARY_ACCEPT_LANGUAGE_VALUE].join(
    ', ',
  );
  response.setHeader(VARY_HEADER, mergedVary);
}

@Injectable()
export class I18nMiddleware implements NestMiddleware {
  use(
    request: RequestWithId,
    response: ResponseWithLocaleHeaders,
    next: () => void,
  ): void {
    const locale = parseAcceptLanguage(
      request.headers?.[ACCEPT_LANGUAGE_HEADER],
    );

    request.locale = locale;
    response.setHeader(CONTENT_LANGUAGE_HEADER, locale);
    appendVaryAcceptLanguage(response);

    runWithLocale(locale, next);
  }
}
