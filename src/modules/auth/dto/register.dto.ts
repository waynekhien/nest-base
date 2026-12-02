import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import {
  EMAIL_MAX_LENGTH,
  NAME_MAX_LENGTH,
  PASSWORD_MAX_BYTES,
  PASSWORD_MIN_LENGTH,
} from '../../../common/constant/user.constant.js';
import { IsValidPassword } from '../../../common/decorator/is-valid-password.decorator.js';

export class RegisterDto {
  @ApiProperty({
    example: 'member@example.com',
    description: 'Email đăng ký, không phân biệt hoa thường và là duy nhất',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(EMAIL_MAX_LENGTH)
  email: string;

  @ApiProperty({
    example: 'Nguyen Van A',
    description: 'Tên hiển thị',
    maxLength: NAME_MAX_LENGTH,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(NAME_MAX_LENGTH)
  name: string;

  @ApiProperty({
    example: 'StrongPassword123',
    description:
      'Mật khẩu tài khoản (8 ký tự đến 72 bytes UTF-8, gồm chữ hoa, chữ thường và chữ số)',
    minLength: PASSWORD_MIN_LENGTH,
    maxLength: PASSWORD_MAX_BYTES,
  })
  @IsString()
  @IsValidPassword()
  password: string;

  @ApiPropertyOptional({
    example: 'Backend developer',
    nullable: true,
    type: String,
    description: 'Mô tả ngắn về bản thân',
  })
  @IsOptional()
  @IsString()
  description?: string | null;
}
