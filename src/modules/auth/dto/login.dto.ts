import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEmail, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  EMAIL_MAX_LENGTH,
  PASSWORD_MAX_LENGTH,
} from '../../../common/constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';

export class LoginDto {
  @ApiProperty({
    example: 'khien@example.com',
    description: 'Email đăng nhập',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: VALIDATION_MESSAGE.EMAIL_INVALID })
  @MaxLength(EMAIL_MAX_LENGTH, { message: VALIDATION_MESSAGE.EMAIL_MAX_LENGTH })
  email: string;

  @ApiProperty({
    example: 'StrongPassword123',
    description: 'Mật khẩu tài khoản',
    maxLength: PASSWORD_MAX_LENGTH,
  })
  @IsString({ message: VALIDATION_MESSAGE.PASSWORD_STRING })
  @IsNotEmpty({ message: VALIDATION_MESSAGE.PASSWORD_REQUIRED })
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: VALIDATION_MESSAGE.PASSWORD_MAX_LENGTH,
  })
  password: string;
}
