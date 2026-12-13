import { ApiProperty } from '@nestjs/swagger';
import { UserGender } from '../enum/user-gender.enum.js';

export class UserResponseDto {
  @ApiProperty({
    example: '3f1c2a4e-8b7d-4c1a-9e0f-5a6b7c8d9e10',
    description: 'Mã định danh người dùng (UUID)',
  })
  id: string;

  @ApiProperty({ example: 'khien@example.com', description: 'Email' })
  email: string;

  @ApiProperty({ example: 'Khien Nguyen', description: 'Tên hiển thị' })
  name: string;

  @ApiProperty({
    example: 'Backend developer',
    nullable: true,
    type: String,
    description: 'Mô tả ngắn về người dùng',
  })
  description: string | null;

  @ApiProperty({
    example: UserGender.MALE,
    enum: UserGender,
    enumName: 'UserGender',
    nullable: true,
    description: 'Giới tính của người dùng',
  })
  gender: UserGender | null;

  @ApiProperty({
    example: '0912345678',
    nullable: true,
    type: String,
    description: 'Số điện thoại liên hệ',
  })
  phone: string | null;

  @ApiProperty({
    example: '2000-05-15',
    nullable: true,
    type: String,
    format: 'date',
    description: 'Ngày sinh của người dùng (định dạng YYYY-MM-DD)',
  })
  dateOfBirth: string | null;

  @ApiProperty({ example: true, description: 'Trạng thái hoạt động' })
  isActive: boolean;

  @ApiProperty({
    example: true,
    description: 'Người dùng đã thiết lập mật khẩu đăng nhập cục bộ hay chưa',
  })
  hasPassword: boolean;

  @ApiProperty({
    example: ['user'],
    type: [String],
    description: 'Danh sách mã vai trò của người dùng',
  })
  roles: string[];

  @ApiProperty({
    example: ['users.read'],
    type: [String],
    description: 'Danh sách mã quyền hiệu lực tổng hợp từ các vai trò',
  })
  permissions: string[];

  @ApiProperty({
    example: '2026-11-10T07:30:00.000Z',
    description: 'Thời điểm tạo',
  })
  createdAt: Date;

  @ApiProperty({
    example: '2026-11-10T07:30:00.000Z',
    description: 'Thời điểm cập nhật gần nhất',
  })
  updatedAt: Date;
}
