import { ApiProperty } from '@nestjs/swagger';
import { OAuthProvider } from '../../../common/enum/oauth-provider.enum.js';

export class OAuthProvidersResponseDto {
  @ApiProperty({
    enum: OAuthProvider,
    isArray: true,
    example: [OAuthProvider.GOOGLE, OAuthProvider.GITHUB],
    description: 'Danh sách nhà cung cấp OAuth đang được cấu hình trên máy chủ',
  })
  providers: OAuthProvider[];
}
