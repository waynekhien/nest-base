import { ApiProperty } from '@nestjs/swagger';

export class PingResponseDto {
  @ApiProperty({
    example: 'pong',
    description: 'Phản hồi kiểm tra kết nối nhanh từ API server',
  })
  message: string;

  @ApiProperty({
    example: '2026-12-05T11:50:00.000Z',
    description: 'Thời điểm phản hồi hiện tại theo chuẩn ISO 8601',
  })
  timestamp: string;
}
