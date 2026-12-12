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
import type { EnvConfig } from '../../config/env.validation.js';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import { PRODUCTION_ENVIRONMENT } from '../constant/environment.constant.js';
import { HttpErrorResponseDto } from '../dto/http-error-response.dto.js';
import { ServerException } from '../exception/server.exception.js';
import { EN_TRANSLATIONS } from '../i18n/en.translation.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';
import { convertErrorToObject } from '../util/convert-error-to-object.util.js';

const FALLBACK_ERROR_CODE = 'http_error';
const UNKNOWN_REQUEST_ID = 'unknown';
const NEST_ROUTE_NOT_FOUND_PREFIX = 'Cannot ';

type HttpErrorBody = Pick<HttpErrorResponseDto, keyof HttpErrorResponseDto>;

@Catch()
export class AllExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionFilter.name);

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly configService: ConfigService<EnvConfig, true>,
  ) {}

  catch(exception: unknown, host: ArgumentsHost): void {
    const { httpAdapter } = this.httpAdapterHost;
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithId>();

    const errorBody =
      exception instanceof HttpException
        ? this.buildHttpExceptionBody(exception)
        : this.buildUnknownErrorBody(exception);

    const responseBody: HttpErrorBody = {
      ...errorBody,
      timestamp: new Date().toISOString(),
    };

    this.logException(request, responseBody, exception);

    if (this.isProduction()) {
      delete responseBody.details;
    }

    httpAdapter.reply(
      context.getResponse(),
      responseBody,
      responseBody.statusCode,
    );
  }

  private buildHttpExceptionBody(exception: HttpException): HttpErrorBody {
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
      !(exception instanceof ServerException) &&
      statusCode === HttpStatus.NOT_FOUND &&
      typeof extractedMessage === 'string' &&
      extractedMessage.startsWith(NEST_ROUTE_NOT_FOUND_PREFIX)
    ) {
      return {
        success: false,
        statusCode: ERROR_RESPONSE.RESOURCE_NOT_FOUND.statusCode,
        errorCode: ERROR_RESPONSE.RESOURCE_NOT_FOUND.errorCode,
        message: EN_TRANSLATIONS[ERROR_RESPONSE.RESOURCE_NOT_FOUND.messageKey],
      };
    }

    return {
      success: false,
      statusCode,
      errorCode:
        typeof responseObject.errorCode === 'string'
          ? responseObject.errorCode
          : this.resolveErrorCodeFromStatus(statusCode),
      message: extractedMessage,
      details:
        exception instanceof ServerException ? exception.details : undefined,
    };
  }

  private buildUnknownErrorBody(exception: unknown): HttpErrorBody {
    return {
      success: false,
      statusCode: ERROR_RESPONSE.INTERNAL_SERVER_ERROR.statusCode,
      errorCode: ERROR_RESPONSE.INTERNAL_SERVER_ERROR.errorCode,
      message:
        EN_TRANSLATIONS[ERROR_RESPONSE.INTERNAL_SERVER_ERROR.messageKey],
      details: convertErrorToObject(exception),
    };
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
