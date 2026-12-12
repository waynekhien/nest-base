import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { DEFAULT_SUCCESS_MESSAGE_KEY } from '../constant/response.constant.js';
import { EN_TRANSLATIONS } from '../i18n/en.translation.js';
import { PaginationMetadataResponseDto } from './pagination-response.dto.js';

export class SuccessResponseDto<T = unknown> {
  @ApiProperty({ example: true })
  success: boolean;

  @ApiProperty({ example: EN_TRANSLATIONS[DEFAULT_SUCCESS_MESSAGE_KEY] })
  message: string;

  @ApiPropertyOptional()
  data?: T;

  @ApiPropertyOptional({ type: PaginationMetadataResponseDto })
  meta?: PaginationMetadataResponseDto;
}
