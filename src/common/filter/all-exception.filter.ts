import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { HttpAdapterHost } from '@nestjs/core';
import { ThrottlerException } from '@nestjs/throttler';
import type { EnvConfig } from '../../config/env.validation.js';
import {
  ERROR_RESPONSE,
  type ErrorResponseDefinition,
} from '../constant/error-response.constant.js';
import { PRODUCTION_ENVIRONMENT } from '../constant/environment.constant.js';
import { HttpErrorResponseDto } from '../dto/http-error-response.dto.js';
import type { AppLocale } from '../enum/locale.enum.js';
import { ServerException } from '../exception/server.exception.js';
import { I18nService } from '../i18n/i18n.service.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';
import {
  applyLocaleResponseHeaders,
  type ResponseWithLocaleHeaders,
} from '../util/apply-locale-response-headers.util.js';
import { convertErrorToObject } from '../util/convert-error-to-object.util.js';

const FALLBACK_ERROR_CODE = 'http_error';
const UNKNOWN_REQUEST_ID = 'unknown';
const NEST_ROUTE_NOT_FOUND_PREFIX = 'Cannot ';

const BODY_PARSER_BAD_REQUEST_TYPES = new Set<string>([
  'entity.parse.failed',
  'encoding.unsupported',
  'charset.unsupported',
  'request.aborted',
]);

const STANDARD_HTTP_ERROR_MAP: Partial<
  Record<number, ErrorResponseDefinition>
> = {
  [HttpStatus.BAD_REQUEST]: ERROR_RESPONSE.BAD_REQUEST,
  [HttpStatus.UNAUTHORIZED]: ERROR_RESPONSE.UNAUTHORIZED,
  [HttpStatus.FORBIDDEN]: ERROR_RESPONSE.RESOURCE_FORBIDDEN,
  [HttpStatus.NOT_FOUND]: ERROR_RESPONSE.RESOURCE_NOT_FOUND,
  [HttpStatus.TOO_MANY_REQUESTS]: ERROR_RESPONSE.TOO_MANY_REQUESTS,
  [HttpStatus.SERVICE_UNAVAILABLE]: ERROR_RESPONSE.SERVICE_UNAVAILABLE,
};

type HttpErrorBody = Pick<HttpErrorResponseDto, keyof HttpErrorResponseDto>;

function hasBodyParserMetadata(
  value: object,
): value is { status?: unknown; statusCode?: unknown; type?: unknown } {
  return 'type' in value && ('status' in value || 'statusCode' in value);
}

function isBodyParserBadRequestError(exception: unknown): boolean {
  if (!(exception instanceof Error) || !hasBodyParserMetadata(exception)) {
    return false;
  }

  const status = exception.status ?? exception.statusCode;

  return (
    status === HttpStatus.BAD_REQUEST &&
    typeof exception.type === 'string' &&
    BODY_PARSER_BAD_REQUEST_TYPES.has(exception.type)
  );
}

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionFilter.name);

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly configService: ConfigService<EnvConfig, true>,
    private readonly i18nService: I18nService,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithId>();
    const response = context.getResponse<ResponseWithLocaleHeaders>();
    const locale = this.i18nService.resolveRequestLocale(request);

    applyLocaleResponseHeaders(response, locale);

    const errorBody = this.resolveErrorBody(exception, locale);

    const responseBody: HttpErrorBody = {
      ...errorBody,
      timestamp: new Date().toISOString(),
    };

    this.logException(request, responseBody, exception);

    if (this.isProduction()) {
      delete responseBody.details;
    }

    httpAdapter.reply(response, responseBody, responseBody.statusCode);
  }

  private resolveErrorBody(
    exception: unknown,
    locale: AppLocale,
  ): HttpErrorBody {
    if (exception instanceof HttpException) {
      return this.buildHttpExceptionBody(exception, locale);
    }

    if (isBodyParserBadRequestError(exception)) {
      return this.buildErrorResponseBody(
        ERROR_RESPONSE.BAD_REQUEST,
        locale,
        convertErrorToObject(exception),
      );
    }

    return this.buildErrorResponseBody(
      ERROR_RESPONSE.INTERNAL_SERVER_ERROR,
      locale,
      convertErrorToObject(exception),
    );
  }

  private buildHttpExceptionBody(
    exception: HttpException,
    locale: AppLocale,
  ): HttpErrorBody {
    if (exception instanceof ServerException) {
      return {
        success: false,
        statusCode: exception.getStatus(),
        errorCode: exception.errorCode,
        message: this.i18nService.translate(
          exception.messageKey,
          locale,
          exception.messageParams,
        ),
        details: exception.details,
      };
    }

    if (exception instanceof ThrottlerException) {
      return this.buildErrorResponseBody(
        ERROR_RESPONSE.TOO_MANY_REQUESTS,
        locale,
      );
    }

    const statusCode = exception.getStatus();
    const rawResponse = exception.getResponse();
    const responseObject: Record<string, unknown> =
      typeof rawResponse === 'object' ? { ...rawResponse } : {};
    const extractedMessage = this.extractMessage(
      rawResponse,
      responseObject,
      exception,
    );

    if (
      statusCode === HttpStatus.NOT_FOUND &&
      typeof extractedMessage === 'string' &&
      extractedMessage.startsWith(NEST_ROUTE_NOT_FOUND_PREFIX)
    ) {
      return this.buildErrorResponseBody(
        ERROR_RESPONSE.RESOURCE_NOT_FOUND,
        locale,
      );
    }

    if (
      typeof extractedMessage === 'string' &&
      this.i18nService.isTranslationKey(extractedMessage)
    ) {
      return {
        success: false,
        statusCode,
        errorCode:
          typeof responseObject.errorCode === 'string'
            ? responseObject.errorCode
            : this.resolveErrorCodeFromStatus(statusCode),
        message: this.i18nService.translate(extractedMessage, locale),
      };
    }

    const standardError = STANDARD_HTTP_ERROR_MAP[statusCode];
    if (standardError) {
      return this.buildErrorResponseBody(standardError, locale, {
        reason: extractedMessage,
      });
    }

    return {
      success: false,
      statusCode,
      errorCode:
        typeof responseObject.errorCode === 'string'
          ? responseObject.errorCode
          : this.resolveErrorCodeFromStatus(statusCode),
      message: extractedMessage,
    };
  }

  private buildErrorResponseBody(
    errorResponse: ErrorResponseDefinition,
    locale: AppLocale,
    details?: unknown,
  ): HttpErrorBody {
    const body: HttpErrorBody = {
      success: false,
      statusCode: errorResponse.statusCode,
      errorCode: errorResponse.errorCode,
      message: this.i18nService.translate(errorResponse.messageKey, locale),
    };

    if (details !== undefined) {
      body.details = details;
    }

    return body;
  }

  private logException(
    request: RequestWithId,
    responseBody: HttpErrorBody,
    exception: unknown,
  ): void {
    const requestId = request.requestId ?? UNKNOWN_REQUEST_ID;
    const method = request.method ?? 'UNKNOWN';
    const url = request.originalUrl ?? request.url ?? '';
    const messageText = Array.isArray(responseBody.message)
      ? responseBody.message.join('; ')
      : responseBody.message;
    const summary = `[${requestId}] ${method} ${url} ${responseBody.statusCode} ${responseBody.errorCode} - ${messageText}`;

    if (responseBody.statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(summary, this.extractErrorStack(exception));
      return;
    }

    this.logger.warn(summary);
  }

  private extractErrorStack(exception: unknown): string {
    if (exception instanceof Error) {
      const causeStack =
        exception.cause instanceof Error && exception.cause.stack
          ? `\nCaused by: ${exception.cause.stack}`
          : '';

      return `${exception.stack ?? exception.message}${causeStack}`;
    }

    return String(exception);
  }

  private extractMessage(
    rawResponse: string | object,
    responseObject: Record<string, unknown>,
    exception: HttpException,
  ): string | string[] {
    if (typeof rawResponse === 'string') {
      return rawResponse;
    }

    const { message } = responseObject;

    if (typeof message === 'string') {
      return message;
    }

    if (
      Array.isArray(message) &&
      message.every((item) => typeof item === 'string')
    ) {
      return message;
    }

    return exception.message;
  }

  private resolveErrorCodeFromStatus(statusCode: number): string {
    const statusName: string | undefined = HttpStatus[statusCode];

    return statusName ? statusName.toLowerCase() : FALLBACK_ERROR_CODE;
  }

  private isProduction(): boolean {
    return (
      this.configService.get('NODE_ENV', { infer: true }) ===
      PRODUCTION_ENVIRONMENT
    );
  }
}
