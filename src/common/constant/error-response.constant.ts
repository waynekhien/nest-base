import { HttpStatus } from '@nestjs/common';
import { ServerExceptionType } from '../enum/server-exception-type.enum.js';

export interface ErrorResponseDefinition {
  statusCode: number;
  errorCode: ServerExceptionType;
  message: string;
}

export const ERROR_RESPONSE = {
  // General
  INTERNAL_SERVER_ERROR: {
    statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
    errorCode: ServerExceptionType.INTERNAL_SERVER_ERROR,
    message: 'Internal Server Error',
  },
  BAD_REQUEST: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.BAD_REQUEST,
    message: 'Bad Request',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.UNAUTHORIZED,
    message: 'Authentication required',
  },
  RESOURCE_FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.RESOURCE_FORBIDDEN,
    message: 'Access denied',
  },
  RESOURCE_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.RESOURCE_NOT_FOUND,
    message: 'Resource not found',
  },
  TOO_MANY_REQUESTS: {
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    errorCode: ServerExceptionType.TOO_MANY_REQUESTS,
    message: 'Too many requests, please try again later',
  },
  SERVICE_UNAVAILABLE: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    errorCode: ServerExceptionType.SERVICE_UNAVAILABLE,
    message: 'Service unavailable',
  },
  REQUEST_PAYLOAD_VALIDATION_ERROR: {
    statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    errorCode: ServerExceptionType.REQUEST_PAYLOAD_VALIDATION_ERROR,
    message: 'Invalid request payload data',
  },
  // Authentication & User
  INVALID_CREDENTIALS: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_CREDENTIALS,
    message:
      'Incorrect username or password. Please check your credentials and try again',
  },
  INVALID_CURRENT_PASSWORD: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.INVALID_CURRENT_PASSWORD,
    message: 'Current password is incorrect',
  },
  PASSWORD_UNCHANGED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.PASSWORD_UNCHANGED,
    message: 'New password must be different from current password',
  },
  INVALID_REFRESH_TOKEN: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_REFRESH_TOKEN,
    message: 'Invalid or expired refresh token',
  },
  USER_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.USER_NOT_FOUND,
    message: 'User not found',
  },
  USER_ALREADY_EXISTS: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.USER_ALREADY_EXISTS,
    message: 'Unable to create account with provided credentials',
  },
  USER_DEACTIVATED: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.USER_DEACTIVATED,
    message: 'Account access denied',
  },
  CANNOT_DELETE_SELF: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.CANNOT_DELETE_SELF,
    message: 'You cannot delete your own account',
  },
  // Roles & Permissions
  ROLE_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.ROLE_NOT_FOUND,
    message: 'Role not found',
  },
  ROLE_ALREADY_EXISTS: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.ROLE_ALREADY_EXISTS,
    message: 'Role code already exists',
  },
  SYSTEM_ROLE_PROTECTED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.SYSTEM_ROLE_PROTECTED,
    message: 'System role cannot be modified or deleted',
  },
  PERMISSION_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.PERMISSION_NOT_FOUND,
    message: 'One or more permissions were not found',
  },
} as const satisfies Record<string, ErrorResponseDefinition>;
