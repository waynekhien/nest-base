import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from '../../../common/constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';
import { IsValidPassword } from '../../../common/decorator/is-valid-password.decorator.js';

export class ChangePasswordDto {
  @ApiProperty({
    example: 'CurrentPassword123',
    description: 'Mật khẩu hiện tại của tài khoản',
    maxLength: PASSWORD_MAX_LENGTH,
  })
  @IsString({ message: VALIDATION_MESSAGE.PASSWORD_STRING })
  @IsNotEmpty({ message: VALIDATION_MESSAGE.CURRENT_PASSWORD_REQUIRED })
  @MaxLength(PASSWORD_MAX_LENGTH, {
    message: VALIDATION_MESSAGE.PASSWORD_MAX_LENGTH,
  })
  currentPassword: string;

  @ApiProperty({
    example: 'NewStrongPassword456',
    description:
      'Mật khẩu mới (8 ký tự đến 72 bytes UTF-8, gồm chữ hoa, chữ thường và chữ số)',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_BYTES,
  })
  @IsString({ message: VALIDATION_MESSAGE.NEW_PASSWORD_STRING })
  @IsValidPassword()
  newPassword: string;
}
