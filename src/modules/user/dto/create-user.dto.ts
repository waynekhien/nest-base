import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import {
  DESCRIPTION_MAX_LENGTH,
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
  PHONE_INVALID_MESSAGE,
  PHONE_MAX_LENGTH,
  PHONE_PATTERN,
} from '../../../common/constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';
import { IsValidDateOfBirth } from '../../../common/decorator/is-valid-date-of-birth.decorator.js';
import { IsValidPassword } from '../../../common/decorator/is-valid-password.decorator.js';
import { UserGender } from '../../../common/enum/user-gender.enum.js';
import { normalizeStringArray } from '../../../common/util/normalize-string-array.util.js';

export class CreateUserDto {
  @ApiProperty({
    example: 'khien@example.com',
    description: 'Email đăng nhập, không phân biệt hoa thường và là duy nhất',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: VALIDATION_MESSAGE.EMAIL_INVALID })
  @MaxLength(EMAIL_MAX_LENGTH, { message: VALIDATION_MESSAGE.EMAIL_MAX_LENGTH })
  email: string;

  @ApiProperty({ example: 'Khien Nguyen', description: 'Tên hiển thị' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString({ message: VALIDATION_MESSAGE.NAME_STRING })
  @IsNotEmpty({ message: VALIDATION_MESSAGE.NAME_REQUIRED })
  @MaxLength(NAME_MAX_LENGTH, { message: VALIDATION_MESSAGE.NAME_MAX_LENGTH })
  name: string;

  @ApiProperty({
    example: 'StrongPassword123',
    description:
      'Mật khẩu gốc (8 ký tự đến 72 bytes UTF-8, gồm chữ hoa, chữ thường và chữ số)',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_BYTES,
  })
  @IsString({ message: VALIDATION_MESSAGE.PASSWORD_STRING })
  @IsValidPassword()
  password: string;

  @ApiPropertyOptional({
    example: 'Backend developer',
    nullable: true,
    type: String,
    maxLength: DESCRIPTION_MAX_LENGTH,
    description: 'Mô tả ngắn về người dùng',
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
    description: 'Giới tính của người dùng',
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
    description: 'Số điện thoại liên hệ',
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
    description: 'Ngày sinh của người dùng (định dạng YYYY-MM-DD)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsValidDateOfBirth()
  dateOfBirth?: string | null;

  @ApiPropertyOptional({
    example: true,
    default: true,
    description: 'Trạng thái hoạt động của tài khoản',
  })
  @IsOptional()
  @IsBoolean({ message: VALIDATION_MESSAGE.IS_ACTIVE_BOOLEAN })
  isActive?: boolean;

  @ApiPropertyOptional({
    example: ['user'],
    type: [String],
    description:
      'Danh sách mã vai trò gán cho người dùng (mặc định ["user"] nếu bỏ trống)',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => normalizeStringArray(value))
  @IsArray({ message: VALIDATION_MESSAGE.ROLE_CODES_ARRAY })
  @ArrayMinSize(1, { message: VALIDATION_MESSAGE.ROLE_CODES_MIN_SIZE })
  @ArrayUnique({ message: VALIDATION_MESSAGE.ROLE_CODES_UNIQUE })
  @IsString({ each: true, message: VALIDATION_MESSAGE.ROLE_CODES_ITEM_STRING })
  roleCodes?: string[];
}
