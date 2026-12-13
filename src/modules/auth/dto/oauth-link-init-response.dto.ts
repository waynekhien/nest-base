import { ApiProperty } from '@nestjs/swagger';

export class OAuthLinkInitResponseDto {
  @ApiProperty({
    example: 'https://accounts.google.com/o/oauth2/v2/auth?...',
    description: 'URL trang ủy quyền của nhà cung cấp OAuth để trình duyệt điều hướng tới',
  })
  authorizationUrl: string;
}
