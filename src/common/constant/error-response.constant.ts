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
    message: 'Lỗi hệ thống, vui lòng thử lại sau',
  },
  BAD_REQUEST: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.BAD_REQUEST,
    message: 'Yêu cầu không hợp lệ',
  },
  UNAUTHORIZED: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.UNAUTHORIZED,
    message: 'Bạn cần đăng nhập để thực hiện thao tác này',
  },
  RESOURCE_FORBIDDEN: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.RESOURCE_FORBIDDEN,
    message: 'Bạn không có quyền thực hiện thao tác này',
  },
  RESOURCE_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.RESOURCE_NOT_FOUND,
    message: 'Không tìm thấy tài nguyên yêu cầu',
  },
  TOO_MANY_REQUESTS: {
    statusCode: HttpStatus.TOO_MANY_REQUESTS,
    errorCode: ServerExceptionType.TOO_MANY_REQUESTS,
    message: 'Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút',
  },
  SERVICE_UNAVAILABLE: {
    statusCode: HttpStatus.SERVICE_UNAVAILABLE,
    errorCode: ServerExceptionType.SERVICE_UNAVAILABLE,
    message: 'Dịch vụ tạm thời không khả dụng, vui lòng thử lại sau',
  },
  REQUEST_PAYLOAD_VALIDATION_ERROR: {
    statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    errorCode: ServerExceptionType.REQUEST_PAYLOAD_VALIDATION_ERROR,
    message: 'Dữ liệu gửi lên chưa hợp lệ, vui lòng kiểm tra lại',
  },
  CSRF_VALIDATION_FAILED: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.CSRF_VALIDATION_FAILED,
    message:
      'Yêu cầu bị từ chối vì lý do bảo mật, vui lòng tải lại trang và thử lại',
  },
  // Authentication & User
  INVALID_CREDENTIALS: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_CREDENTIALS,
    message: 'Email hoặc mật khẩu không chính xác',
  },
  INVALID_CURRENT_PASSWORD: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.INVALID_CURRENT_PASSWORD,
    message: 'Mật khẩu hiện tại không chính xác',
  },
  PASSWORD_UNCHANGED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.PASSWORD_UNCHANGED,
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
  },
  INVALID_REFRESH_TOKEN: {
    statusCode: HttpStatus.UNAUTHORIZED,
    errorCode: ServerExceptionType.INVALID_REFRESH_TOKEN,
    message: 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại',
  },
  USER_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.USER_NOT_FOUND,
    message: 'Không tìm thấy thông tin tài khoản',
  },
  USER_ALREADY_EXISTS: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.USER_ALREADY_EXISTS,
    message: 'Email này đã được sử dụng',
  },
  USER_DEACTIVATED: {
    statusCode: HttpStatus.FORBIDDEN,
    errorCode: ServerExceptionType.USER_DEACTIVATED,
    message: 'Tài khoản của bạn đã bị vô hiệu hóa',
  },
  CANNOT_DELETE_SELF: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.CANNOT_DELETE_SELF,
    message: 'Bạn không thể tự xóa tài khoản của chính mình',
  },
  // Roles & Permissions
  ROLE_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.ROLE_NOT_FOUND,
    message: 'Không tìm thấy vai trò',
  },
  ROLE_ALREADY_EXISTS: {
    statusCode: HttpStatus.CONFLICT,
    errorCode: ServerExceptionType.ROLE_ALREADY_EXISTS,
    message: 'Mã vai trò đã tồn tại',
  },
  SYSTEM_ROLE_PROTECTED: {
    statusCode: HttpStatus.BAD_REQUEST,
    errorCode: ServerExceptionType.SYSTEM_ROLE_PROTECTED,
    message: 'Không thể chỉnh sửa hoặc xóa vai trò mặc định của hệ thống',
  },
  PERMISSION_NOT_FOUND: {
    statusCode: HttpStatus.NOT_FOUND,
    errorCode: ServerExceptionType.PERMISSION_NOT_FOUND,
    message: 'Không tìm thấy một hoặc nhiều quyền được chọn',
  },
} as const satisfies Record<string, ErrorResponseDefinition>;
