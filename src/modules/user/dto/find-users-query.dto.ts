import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { ROLE_CODE_MAX_LENGTH } from '../../../common/constant/rbac.constant.js';
import { EMAIL_MAX_LENGTH } from '../../../common/constant/user.constant.js';
import { PaginationQueryDto } from '../../../common/dto/pagination-query.dto.js';
import { UserGender } from '../../../common/enum/user-gender.enum.js';

function transformOptionalQueryBoolean(value: unknown): unknown {
  if (value === 'true') {
    return true;
  }

  if (value === 'false') {
    return false;
  }

  return value;
}

export class FindUsersQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    example: 'khien',
    description:
      'Tìm kiếm gần đúng theo email, tên hoặc số điện thoại (không phân biệt hoa thường)',
    maxLength: EMAIL_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(EMAIL_MAX_LENGTH)
  search?: string;

  @ApiPropertyOptional({
    type: Boolean,
    example: true,
    description: 'Lọc theo trạng thái hoạt động (true hoặc false)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    transformOptionalQueryBoolean(value),
  )
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({
    example: 'admin',
    description: 'Lọc người dùng theo mã vai trò',
    maxLength: ROLE_CODE_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @MaxLength(ROLE_CODE_MAX_LENGTH)
  role?: string;

  @ApiPropertyOptional({
    enum: UserGender,
    enumName: 'UserGender',
    example: UserGender.MALE,
    description: 'Lọc người dùng theo giới tính',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEnum(UserGender)
  gender?: UserGender;
}
