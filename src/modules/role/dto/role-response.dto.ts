import { ApiProperty } from '@nestjs/swagger';

export class RoleResponseDto {
  @ApiProperty({
    example: '3f1c2a4e-8b7d-4c1a-9e0f-5a6b7c8d9e10',
    description: 'Mã định danh vai trò (UUID)',
  })
  id: string;

  @ApiProperty({
    example: 'editor',
    description:
      'Mã vai trò duy nhất (chữ thường, số, gạch dưới hoặc gạch ngang)',
  })
  code: string;

  @ApiProperty({
    example: 'Content Editor',
    description: 'Tên hiển thị của vai trò',
  })
  name: string;

  @ApiProperty({
    example: 'Quản lý nội dung và xem danh sách người dùng',
    nullable: true,
    type: String,
    description: 'Mô tả vai trò',
  })
  description: string | null;

  @ApiProperty({
    example: false,
    description: 'Đánh dấu vai trò mặc định của hệ thống (không thể xóa)',
  })
  isSystem: boolean;

  @ApiProperty({
    example: ['users.read'],
    type: [String],
    description: 'Danh sách mã quyền được gán cho vai trò',
  })
  permissions: string[];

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
