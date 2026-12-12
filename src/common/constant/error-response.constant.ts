import { HttpStatus } from '@nestjs/common';
import { ServerExceptionType } from '../enum/server-exception-type.enum.js';
import type { TranslationKey } from '../i18n/i18n.type.js';

export interface ErrorResponseDefinition {
  statusCode: number;
  errorCode: ServerExceptionType;
  messageKey: TranslationKey;
}

export const ERROR_RESPONSE = {
  // General
  INTERNAL_SERVER_ERROR: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: ServerExceptionType.INTERNAL_SERVER_ERROR,
    messageKey: 'error.internalServerError',
  },
  BAD_REQUEST: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.BAD_REQUEST,
    messageKey: 'error.badRequest',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.UNAUTHORIZED,
    messageKey: 'error.unauthorized',
  },
  RESOURCE_FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.RESOURCE_FORBIDDEN,
    messageKey: 'error.resourceForbidden',
  },
  RESOURCE_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.RESOURCE_NOT_FOUND,
    messageKey: 'error.resourceNotFound',
  },
  TOO_MANY_REQUESTS: {
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    errorCode: ServerExceptionType.TOO_MANY_REQUESTS,
    messageKey: 'error.tooManyRequests',
  },
  SERVICE_UNAVAILABLE: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    errorCode: ServerExceptionType.SERVICE_UNAVAILABLE,
    messageKey: 'error.serviceUnavailable',
  },
  REQUEST_PAYLOAD_VALIDATION_ERROR: {
    statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    errorCode: ServerExceptionType.REQUEST_PAYLOAD_VALIDATION_ERROR,
    messageKey: 'error.requestPayloadValidationError',
  },
  CSRF_VALIDATION_FAILED: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.CSRF_VALIDATION_FAILED,
    messageKey: 'error.csrfValidationFailed',
  },
  // Authentication & User
  INVALID_CREDENTIALS: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_CREDENTIALS,
    messageKey: 'error.invalidCredentials',
  },
  INVALID_CURRENT_PASSWORD: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.INVALID_CURRENT_PASSWORD,
    messageKey: 'error.invalidCurrentPassword',
  },
  PASSWORD_UNCHANGED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.PASSWORD_UNCHANGED,
    messageKey: 'error.passwordUnchanged',
  },
  INVALID_REFRESH_TOKEN: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_REFRESH_TOKEN,
    messageKey: 'error.invalidRefreshToken',
  },
  USER_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.USER_NOT_FOUND,
    messageKey: 'error.userNotFound',
  },
  USER_ALREADY_EXISTS: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.USER_ALREADY_EXISTS,
    messageKey: 'error.userAlreadyExists',
  },
  USER_DEACTIVATED: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.USER_DEACTIVATED,
    messageKey: 'error.userDeactivated',
  },
  CANNOT_DELETE_SELF: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.CANNOT_DELETE_SELF,
    messageKey: 'error.cannotDeleteSelf',
  },
  // Roles & Permissions
  ROLE_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.ROLE_NOT_FOUND,
    messageKey: 'error.roleNotFound',
  },
  ROLE_ALREADY_EXISTS: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.ROLE_ALREADY_EXISTS,
    messageKey: 'error.roleAlreadyExists',
  },
  SYSTEM_ROLE_PROTECTED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.SYSTEM_ROLE_PROTECTED,
    messageKey: 'error.systemRoleProtected',
  },
  PERMISSION_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.PERMISSION_NOT_FOUND,
    messageKey: 'error.permissionNotFound',
  },
} as const satisfies Record<string, ErrorResponseDefinition>;
