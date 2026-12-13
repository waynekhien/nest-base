import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ThrottlerException } from '@nestjs/throttler';
import type { Response } from 'express';
import type { EnvConfig } from '../../config/env.validation.js';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import { OAuthIntent } from '../enum/oauth-intent.enum.js';
import { ServerException } from '../exception/server.exception.js';
import { I18nService } from '../i18n/i18n.service.js';
import type { OAuthStateCookieConfig } from '../interface/oauth-provider-config.interface.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';
import { applyLocaleResponseHeaders } from '../util/apply-locale-response-headers.util.js';
import { buildOAuthErrorRedirectUrl } from '../util/oauth-redirect-url.util.js';
import {
  clearOAuthStateCookie,
  resolveOAuthStateCookieConfig,
} from '../util/oauth-state-cookie.util.js';
import {
  extractOAuthCallbackCandidatesFromRequest,
  parseOAuthFrontendCallbackUrls,
  resolveAllowedOAuthFrontendCallbackUrl,
} from '../util/parse-oauth-callback-urls.util.js';

const UNKNOWN_REQUEST_ID = 'unknown';

function extractProviderParam(request: RequestWithId): string | undefined {
  const rawProvider = request.params?.provider;

  if (typeof rawProvider === 'string') {
    return rawProvider;
  }

  if (Array.isArray(rawProvider) && rawProvider.length > 0) {
    return rawProvider[0];
  }

  return undefined;
}

function extractErrorStack(exception: unknown): string {
  if (exception instanceof Error) {
    const causeStack =
      exception.cause instanceof Error && exception.cause.stack
        ? `\nCaused by: ${exception.cause.stack}`
        : '';

    return `${exception.stack ?? exception.message}${causeStack}`;
  }

  return String(exception);
}

@Catch()
@Injectable()
export class OAuthCallbackExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(OAuthCallbackExceptionFilter.name);
  private readonly oauthStateCookieConfig: OAuthStateCookieConfig;

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly i18nService: I18nService,
  ) {
    this.oauthStateCookieConfig = resolveOAuthStateCookieConfig(configService);
  }

  catch(exception: unknown, host: ArgumentsHost): void {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithId>();
    const response = context.getResponse<Response>();

    clearOAuthStateCookie(response, this.oauthStateCookieConfig);

    const resolvedError = this.resolveErrorMetadata(exception);
    this.logException(request, resolvedError.statusCode, resolvedError.errorCode, exception);

    const allowedFrontendCallbackUrls = parseOAuthFrontendCallbackUrls(
      this.configService.get('OAUTH_FRONTEND_CALLBACK_URL', { infer: true }),
    );

    if (allowedFrontendCallbackUrls.length === 0) {
      const locale = this.i18nService.resolveRequestLocale(request);
      applyLocaleResponseHeaders(response, locale);

      response.status(resolvedError.statusCode).json({
        success: false,
        statusCode: resolvedError.statusCode,
        errorCode: resolvedError.errorCode,
        message: this.i18nService.translate(
          resolvedError.messageKey,
          locale,
          resolvedError.messageParams,
        ),
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const frontendCallbackUrl =
      request.oauthFrontendCallbackUrl ??
      resolveAllowedOAuthFrontendCallbackUrl(
        allowedFrontendCallbackUrls,
        extractOAuthCallbackCandidatesFromRequest(request),
      );
    const intent = request.oauthIntent ?? OAuthIntent.LOGIN;
    const provider = extractProviderParam(request);
    const redirectUrl = buildOAuthErrorRedirectUrl(
      frontendCallbackUrl,
      intent,
      provider,
      resolvedError.errorCode,
    );

    response.redirect(HttpStatus.FOUND, redirectUrl);
  }

  private resolveErrorMetadata(exception: unknown) {
    if (exception instanceof ServerException) {
      return {
        statusCode: exception.getStatus(),
        errorCode: exception.errorCode,
        messageKey: exception.messageKey,
        messageParams: exception.messageParams,
      };
    }

    if (exception instanceof ThrottlerException) {
      return {
        statusCode: ERROR_RESPONSE.TOO_MANY_REQUESTS.statusCode,
        errorCode: ERROR_RESPONSE.TOO_MANY_REQUESTS.errorCode,
        messageKey: ERROR_RESPONSE.TOO_MANY_REQUESTS.messageKey,
        messageParams: undefined,
      };
    }

    return {
      statusCode: ERROR_RESPONSE.OAUTH_PROVIDER_ERROR.statusCode,
      errorCode: ERROR_RESPONSE.OAUTH_PROVIDER_ERROR.errorCode,
      messageKey: ERROR_RESPONSE.OAUTH_PROVIDER_ERROR.messageKey,
      messageParams: undefined,
    };
  }

  private logException(
    request: RequestWithId,
    statusCode: number,
    errorCode: string,
    exception: unknown,
  ): void {
    const requestId = request.requestId ?? UNKNOWN_REQUEST_ID;
    const method = request.method ?? 'UNKNOWN';
    const url = request.originalUrl ?? request.url ?? '';
    const summary = `[${requestId}] ${method} ${url} ${statusCode} ${errorCode}`;

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(summary, extractErrorStack(exception));
      return;
    }

    this.logger.warn(summary);
  }
}
