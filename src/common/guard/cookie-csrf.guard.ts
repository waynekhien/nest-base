import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { EnvConfig } from '../../config/env.validation.js';
import {
  AUTH_COOKIE_SAME_SITE,
  type AuthCookieSameSite,
} from '../constant/auth.constant.js';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import {
  CSRF_HEADER_NAME,
  CSRF_HEADER_VALUE,
  SEC_FETCH_SITE_CROSS_SITE,
  SEC_FETCH_SITE_HEADER,
} from '../constant/security.constant.js';
import { ServerException } from '../exception/server.exception.js';
import {
  normalizeOrigin,
  parseCorsOrigins,
} from '../util/parse-cors-origins.util.js';

function readHeaderValue(header: string | string[] | undefined): string | null {
  if (typeof header === 'string') {
    const trimmed = header.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (Array.isArray(header) && header.length > 0) {
    const firstValue = header[0]?.trim();
    return firstValue && firstValue.length > 0 ? firstValue : null;
  }

  return null;
}

@Injectable()
export class CookieCsrfGuard implements CanActivate {
  private readonly allowedOrigins: ReadonlySet<string> | null;
  private readonly cookieSameSite: AuthCookieSameSite;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const rawCorsOrigins = configService.get('CORS_ORIGINS', { infer: true });
    const parsedOrigins = parseCorsOrigins(rawCorsOrigins);

    if (parsedOrigins === true) {
      this.allowedOrigins = null;
    } else if (Array.isArray(parsedOrigins)) {
      this.allowedOrigins = new Set(parsedOrigins.map(normalizeOrigin));
    } else {
      this.allowedOrigins = new Set<string>();
    }

    this.cookieSameSite = configService.get('AUTH_COOKIE_SAME_SITE', {
      infer: true,
    });
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    this.assertCsrfHeader(request);
    this.assertFetchSite(request);
    this.assertAllowedOrigin(request);

    return true;
  }

  private assertCsrfHeader(request: Request): void {
    const requestedWith = readHeaderValue(request.headers[CSRF_HEADER_NAME]);

    if (
      requestedWith === null ||
      requestedWith.toLowerCase() !== CSRF_HEADER_VALUE.toLowerCase()
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.CSRF_VALIDATION_FAILED,
      );
    }
  }

  private assertFetchSite(request: Request): void {
    const secFetchSite = readHeaderValue(
      request.headers[SEC_FETCH_SITE_HEADER],
    )?.toLowerCase();

    if (
      secFetchSite === SEC_FETCH_SITE_CROSS_SITE &&
      this.cookieSameSite !== AUTH_COOKIE_SAME_SITE.NONE
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.CSRF_VALIDATION_FAILED,
      );
    }
  }

  private assertAllowedOrigin(request: Request): void {
    if (this.allowedOrigins === null) {
      return;
    }

    const requestOrigin = this.resolveRequestOrigin(request);

    if (requestOrigin !== null && !this.allowedOrigins.has(requestOrigin)) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.CSRF_VALIDATION_FAILED,
      );
    }
  }

  private resolveRequestOrigin(request: Request): string | null {
    const originHeader = readHeaderValue(request.headers.origin);

    if (originHeader !== null) {
      return normalizeOrigin(originHeader);
    }

    const refererHeader = readHeaderValue(request.headers.referer);

    if (refererHeader === null) {
      return null;
    }

    if (!URL.canParse(refererHeader)) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.CSRF_VALIDATION_FAILED,
      );
    }

    return normalizeOrigin(new URL(refererHeader).origin);
  }
}
