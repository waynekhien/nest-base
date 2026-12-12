import { HttpException } from '@nestjs/common';
import type { ErrorResponseDefinition } from '../constant/error-response.constant.js';
import type { ServerExceptionType } from '../enum/server-exception-type.enum.js';
import { EN_TRANSLATIONS } from '../i18n/en.translation.js';
import type {
  TranslationKey,
  TranslationParams,
} from '../i18n/i18n.type.js';

export interface ServerExceptionOptions {
  details?: unknown;
  cause?: unknown;
  messageKey?: TranslationKey;
  messageParams?: TranslationParams;
}

export class ServerException extends HttpException {
  public readonly errorCode: ServerExceptionType;
  public readonly messageKey: TranslationKey;
  public readonly messageParams?: TranslationParams;
  public readonly details?: unknown;

  constructor(
    errorResponse: ErrorResponseDefinition,
    options: ServerExceptionOptions = {},
  ) {
    const resolvedMessageKey = options.messageKey ?? errorResponse.messageKey;
    super(
      {
        statusCode: errorResponse.statusCode,
        errorCode: errorResponse.errorCode,
        message: EN_TRANSLATIONS[resolvedMessageKey],
      },
      errorResponse.statusCode,
      {
        cause: options.cause,
      },
    );
    this.errorCode = errorResponse.errorCode;
    this.messageKey = resolvedMessageKey;
    this.messageParams = options.messageParams;
    this.details = options.details;
  }

  static fromErrorResponse(
    errorResponse: ErrorResponseDefinition,
    options: ServerExceptionOptions = {},
  ): ServerException {
    return new ServerException(errorResponse, options);
  }
}
