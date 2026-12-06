import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';
import { VALIDATION_MESSAGE } from '../../../common/constant/validation-message.constant.js';

export class RefreshTokenDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description:
      'Refresh token được cấp khi đăng nhập hoặc lần làm mới gần nhất',
  })
  @IsString({ message: VALIDATION_MESSAGE.REFRESH_TOKEN_STRING })
  @IsNotEmpty({ message: VALIDATION_MESSAGE.REFRESH_TOKEN_REQUIRED })
  refreshToken: string;
}
