import { ApiProperty } from '@nestjs/swagger';
import { OAuthProvider } from '../../../common/enum/oauth-provider.enum.js';

export class ConnectedOAuthAccountResponseDto {
  @ApiProperty({
    enum: OAuthProvider,
    enumName: 'OAuthProvider',
    example: OAuthProvider.GOOGLE,
    description: 'Nhà cung cấp OAuth đã liên kết',
  })
  provider: OAuthProvider;

  @ApiProperty({
    example: 'member@gmail.com',
    nullable: true,
    type: String,
    description: 'Email hiển thị từ nhà cung cấp OAuth',
  })
  email: string | null;

  @ApiProperty({
    example: '2026-12-13T07:00:00.000Z',
    description: 'Thời điểm liên kết tài khoản OAuth',
  })
  connectedAt: Date;
}
