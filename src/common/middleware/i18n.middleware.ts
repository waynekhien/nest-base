import { Injectable, type NestMiddleware } from '@nestjs/common';
import { ACCEPT_LANGUAGE_HEADER } from '../constant/i18n.constant.js';
import { runWithLocale } from '../i18n/i18n.context.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';
import {
  applyLocaleResponseHeaders,
  type ResponseWithLocaleHeaders,
} from '../util/apply-locale-response-headers.util.js';
import { parseAcceptLanguage } from '../util/parse-accept-language.util.js';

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
    applyLocaleResponseHeaders(response, locale);

    runWithLocale(locale, next);
  }
}
