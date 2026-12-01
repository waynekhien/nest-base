import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';
import { NAME_MAX_LENGTH } from '../../../common/constant/user.constant.js';

export class UpdateProfileDto {
  @ApiPropertyOptional({
    example: 'Khien Nguyen',
    description: 'Tên hiển thị mới',
    maxLength: NAME_MAX_LENGTH,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(NAME_MAX_LENGTH)
  name?: string;

  @ApiPropertyOptional({
    example: 'Backend developer',
    nullable: true,
    type: String,
    description: 'Mô tả ngắn về bản thân (truyền null để xóa mô tả)',
  })
  @IsOptional()
  @IsString()
  description?: string | null;
}
