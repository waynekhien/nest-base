import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  ROLE_CODE_MAX_LENGTH,
  ROLE_CODE_PATTERN,
  ROLE_NAME_MAX_LENGTH,
} from '../../../common/constant/rbac.constant.js';
import { normalizeStringArray } from '../../../common/util/normalize-string-array.util.js';

export class CreateRoleDto {
  @ApiProperty({
    example: 'editor',
    description: 'Mã vai trò duy nhất (chữ thường, bắt đầu bằng chữ cái)',
    maxLength: ROLE_CODE_MAX_LENGTH,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(ROLE_CODE_MAX_LENGTH)
  @Matches(ROLE_CODE_PATTERN, {
    message:
      'code must start with a lowercase letter and contain only lowercase letters, numbers, underscores, or hyphens',
  })
  code: string;

  @ApiProperty({
    example: 'Content Editor',
    description: 'Tên hiển thị của vai trò',
    maxLength: ROLE_NAME_MAX_LENGTH,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(ROLE_NAME_MAX_LENGTH)
  name: string;

  @ApiPropertyOptional({
    example: 'Quản lý nội dung và xem danh sách người dùng',
    nullable: true,
    type: String,
    description: 'Mô tả ngắn về vai trò',
  })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({
    example: ['users.read'],
    type: [String],
    description: 'Danh sách mã quyền gán cho vai trò',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => normalizeStringArray(value))
  @IsArray()
  @ArrayUnique()
  @IsString({ each: true })
  permissionCodes?: string[];
}
