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
  PASSWORD_NOT_SET: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.PASSWORD_NOT_SET,
    messageKey: 'error.passwordNotSet',
  },
  PASSWORD_ALREADY_SET: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.PASSWORD_ALREADY_SET,
    messageKey: 'error.passwordAlreadySet',
  },
  INVALID_REFRESH_TOKEN: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_REFRESH_TOKEN,
    messageKey: 'error.invalidRefreshToken',
  },
  // OAuth 2.0
  OAUTH_UNSUPPORTED_PROVIDER: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.OAUTH_UNSUPPORTED_PROVIDER,
    messageKey: 'error.oauthUnsupportedProvider',
  },
  OAUTH_ACCESS_DENIED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.OAUTH_ACCESS_DENIED,
    messageKey: 'error.oauthAccessDenied',
  },
  OAUTH_INVALID_STATE: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.OAUTH_INVALID_STATE,
    messageKey: 'error.oauthInvalidState',
  },
  OAUTH_EMAIL_NOT_VERIFIED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.OAUTH_EMAIL_NOT_VERIFIED,
    messageKey: 'error.oauthEmailNotVerified',
  },
  OAUTH_CANNOT_UNLINK_LAST_METHOD: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.OAUTH_CANNOT_UNLINK_LAST_METHOD,
    messageKey: 'error.oauthCannotUnlinkLastMethod',
  },
  INVALID_OAUTH_EXCHANGE_CODE: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_OAUTH_EXCHANGE_CODE,
    messageKey: 'error.invalidOAuthExchangeCode',
  },
  OAUTH_ACCOUNT_NOT_LINKED: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.OAUTH_ACCOUNT_NOT_LINKED,
    messageKey: 'error.oauthAccountNotLinked',
  },
  OAUTH_EMAIL_ALREADY_REGISTERED: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.OAUTH_EMAIL_ALREADY_REGISTERED,
    messageKey: 'error.oauthEmailAlreadyRegistered',
  },
  OAUTH_ACCOUNT_ALREADY_LINKED: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.OAUTH_ACCOUNT_ALREADY_LINKED,
    messageKey: 'error.oauthAccountAlreadyLinked',
  },
  OAUTH_PROVIDER_ALREADY_LINKED: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.OAUTH_PROVIDER_ALREADY_LINKED,
    messageKey: 'error.oauthProviderAlreadyLinked',
  },
  OAUTH_PROVIDER_ERROR: {
    statusCode: HttpStatus.BAD_GATEWAY,
    errorCode: ServerExceptionType.OAUTH_PROVIDER_ERROR,
    messageKey: 'error.oauthProviderError',
  },
  OAUTH_PROVIDER_NOT_CONFIGURED: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    errorCode: ServerExceptionType.OAUTH_PROVIDER_NOT_CONFIGURED,
    messageKey: 'error.oauthProviderNotConfigured',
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
