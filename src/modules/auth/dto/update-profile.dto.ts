import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  DESCRIPTION_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PHONE_INVALID_MESSAGE,
  PHONE_MAX_LENGTH,
  PHONE_PATTERN,
} from '../../../common/constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';
import { IsValidDateOfBirth } from '../../../common/decorator/is-valid-date-of-birth.decorator.js';
import { UserGender } from '../../../common/enum/user-gender.enum.js';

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
  @IsString({ message: VALIDATION_MESSAGE.NAME_STRING })
  @IsNotEmpty({ message: VALIDATION_MESSAGE.NAME_REQUIRED })
  @MaxLength(NAME_MAX_LENGTH, { message: VALIDATION_MESSAGE.NAME_MAX_LENGTH })
  name?: string;

  @ApiPropertyOptional({
    example: 'Backend developer',
    nullable: true,
    type: String,
    maxLength: DESCRIPTION_MAX_LENGTH,
    description: 'Mô tả ngắn về bản thân (truyền null để xóa mô tả)',
  })
  @IsOptional()
  @IsString({ message: VALIDATION_MESSAGE.DESCRIPTION_STRING })
  @MaxLength(DESCRIPTION_MAX_LENGTH, {
    message: VALIDATION_MESSAGE.DESCRIPTION_MAX_LENGTH,
  })
  description?: string | null;

  @ApiPropertyOptional({
    example: UserGender.MALE,
    enum: UserGender,
    enumName: 'UserGender',
    nullable: true,
    description: 'Giới tính (truyền null để xóa giới tính)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEnum(UserGender, { message: VALIDATION_MESSAGE.GENDER_INVALID })
  gender?: UserGender | null;

  @ApiPropertyOptional({
    example: '0912345678',
    nullable: true,
    type: String,
    maxLength: PHONE_MAX_LENGTH,
    description: 'Số điện thoại liên hệ (truyền null để xóa số điện thoại)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: VALIDATION_MESSAGE.PHONE_STRING })
  @MaxLength(PHONE_MAX_LENGTH, { message: VALIDATION_MESSAGE.PHONE_MAX_LENGTH })
  @Matches(PHONE_PATTERN, {
    message: PHONE_INVALID_MESSAGE,
  })
  phone?: string | null;

  @ApiPropertyOptional({
    example: '2000-05-15',
    nullable: true,
    type: String,
    format: 'date',
    description:
      'Ngày sinh (định dạng YYYY-MM-DD, truyền null để xóa ngày sinh)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsValidDateOfBirth()
  dateOfBirth?: string | null;
}
