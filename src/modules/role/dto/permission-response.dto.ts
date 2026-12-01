import { ApiProperty } from '@nestjs/swagger';

export class PermissionResponseDto {
  @ApiProperty({
    example: '3f1c2a4e-8b7d-4c1a-9e0f-5a6b7c8d9e10',
    description: 'Mã định danh quyền (UUID)',
  })
  id: string;

  @ApiProperty({
    example: 'users.read',
    description: 'Mã quyền duy nhất theo định dạng <module>.<action>',
  })
  code: string;

  @ApiProperty({
    example: 'View users',
    description: 'Tên hiển thị của quyền',
  })
  name: string;

  @ApiProperty({
    example: 'Cho phép xem danh sách và chi tiết người dùng',
    nullable: true,
    type: String,
    description: 'Mô tả chi tiết quyền',
  })
  description: string | null;

  @ApiProperty({
    example: '2026-12-01T07:30:00.000Z',
    description: 'Thời điểm tạo',
  })
  createdAt: Date;

  @ApiProperty({
    example: '2026-12-01T07:30:00.000Z',
    description: 'Thời điểm cập nhật gần nhất',
  })
  updatedAt: Date;
}
