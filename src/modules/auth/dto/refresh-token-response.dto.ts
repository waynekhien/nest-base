import { ApiProperty } from '@nestjs/swagger';

export class RefreshTokenResponseDto {
  @ApiProperty({
    example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    description:
      'JWT access token mới dùng cho header Authorization: Bearer <token> (refresh token mới được xoay vòng qua HttpOnly Cookie)',
  })
  accessToken: string;
}
