import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import { EN_TRANSLATIONS } from '../i18n/en.translation.js';

export class HttpErrorResponseDto {
  @ApiProperty({
    example: false,
    description: 'Luôn là false với response lỗi',
  })
  success: boolean;

  @ApiProperty({ example: 404, description: 'HTTP status code' })
  statusCode: number;

  @ApiProperty({
    example: ERROR_RESPONSE.USER_NOT_FOUND.errorCode,
    description: 'Mã lỗi để client xử lý theo nghiệp vụ',
  })
  errorCode: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
    example: EN_TRANSLATIONS[ERROR_RESPONSE.USER_NOT_FOUND.messageKey],
    description: 'Thông điệp lỗi',
  })
  message: string | string[];

  @ApiPropertyOptional({
    example: '2026-11-10T08:00:00.000Z',
    description: 'Thời điểm xảy ra lỗi theo chuẩn ISO 8601',
  })
  timestamp?: string;

  @ApiPropertyOptional({
    type: Object,
    description: 'Chi tiết lỗi, chỉ trả về ở môi trường không phải production',
  })
  details?: unknown;
}
