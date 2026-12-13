import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';
import {
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
} from '../../../common/constant/user.constant.js';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';
import { IsValidPassword } from '../../../common/decorator/is-valid-password.decorator.js';

export class SetPasswordDto {
  @ApiProperty({
    example: 'NewStrongPassword456',
    description:
      'Mật khẩu thiết lập lần đầu (8 ký tự đến 72 bytes UTF-8, gồm chữ hoa, chữ thường và chữ số)',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_BYTES,
  })
  @IsString({ message: VALIDATION_MESSAGE.NEW_PASSWORD_STRING })
  @IsValidPassword()
  newPassword: string;
}
