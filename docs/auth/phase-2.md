# Phase 2 — Phân quyền RBAC & Mở rộng Auth

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Bổ sung cơ chế phân quyền theo vai trò (RBAC) để ngăn người dùng thường truy cập API quản trị `/users`, đồng thời hoàn thiện các endpoint xác thực và quản lý tài khoản cá nhân phổ biến của một ứng dụng backend chuẩn.

---

## 2. Điểm cần chốt trước khi triển khai

- [ ] **Đăng ký công khai (`POST /auth/register`):** Có mở cho người dùng tự đăng ký không, hay chỉ tạo tài khoản qua Admin?
- [ ] **Mô hình phân quyền:** Dùng cột enum `role` (`ADMIN`, `USER`) trực tiếp trên bảng `users` hay tách bảng `roles`/`permissions` động?
- [ ] **Filter/Search cho `GET /users`:** Có gộp luôn tính năng tìm kiếm theo `email`/`name` và lọc theo `isActive`/`role` vào Phase 2 không?

---

## 3. Checklist đầu việc dự kiến

### 3.1. Vai trò người dùng (`UserRole`) & Migration
- [ ] Tạo `src/common/enum/user-role.enum.ts` định nghĩa `UserRole` (`ADMIN = 'admin'`, `USER = 'user'`).
- [ ] Thêm cột `role` (`enum`, mặc định `UserRole.USER`) vào `src/common/entity/user.entity.ts`.
- [ ] Tạo migration mới thêm enum type và cột `role` cho bảng `users`.
- [ ] Cập nhật `UserResponseDto`, `mapUserToResponseDto`, `CreateUserDto` (tuỳ chọn `role`, mặc định `USER`), `JwtAccessPayload` và `isJwtAccessPayload`.

### 3.2. RBAC Guard & Decorator
- [ ] Tạo `src/common/decorator/roles.decorator.ts` (`@Roles(...roles: UserRole[])` với `ROLES_KEY`).
- [ ] Tạo `src/common/guard/roles.guard.ts` đọc metadata `ROLES_KEY`, so khớp `request.user.role` và throw `ServerException.fromErrorResponse(ERROR_RESPONSE.RESOURCE_FORBIDDEN)` khi không đủ quyền.
- [ ] Đăng ký `RolesGuard` làm `APP_GUARD` trong `src/app.module.ts` ngay sau `JwtAuthGuard`.

### 3.3. Bảo vệ `UserController`
- [ ] Gắn `@Roles(UserRole.ADMIN)` ở class level của `src/modules/user/user.controller.ts`.
- [ ] Bổ sung `@ApiUnauthorizedResponse` và `@ApiForbiddenResponse` cho tài liệu Swagger của `/users`.
- [ ] Chặn admin tự xóa chính mình ở `DELETE /users/:id` (truyền `@CurrentUser()` để kiểm tra, trả lỗi nghiệp vụ tường minh).
- [ ] (Tuỳ chọn) Tạo `src/modules/user/dto/find-users-query.dto.ts` kế thừa `PaginationQueryDto` hỗ trợ `search`, `isActive`, `role`.

### 3.4. Mở rộng các endpoint Auth
- [ ] `POST /auth/register` (`@Public()`, nếu chốt mở đăng ký công khai): tạo `RegisterDto` (chỉ nhận `email`, `name`, `password`, `description?`), luôn gán `role: UserRole.USER` và `isActive: true`.
- [ ] `POST /auth/logout-all`: đăng xuất khỏi toàn bộ thiết bị (thu hồi mọi refresh token đang hoạt động của user hiện tại), trả `204 No Content`.
- [ ] `PATCH /auth/change-password`: tạo `ChangePasswordDto` (`currentPassword`, `newPassword`), xác thực mật khẩu hiện tại, cập nhật mật khẩu mới và thu hồi toàn bộ refresh token cũ trong cùng transaction.
- [ ] `PATCH /auth/me`: tạo `UpdateProfileDto` (chỉ cho sửa `name`, `description`), không cho tự sửa `role` hay `isActive`.

---

## 4. Tiêu chí kiểm chứng (Verification)

- [ ] `yarn lint` (`0 warnings, 0 errors`), `yarn tsc --noEmit` (`0 errors`), `yarn build` thành công.
- [ ] `yarn migration:run` và `migration:generate --check` khớp 100% schema sau khi thêm cột `role`.
- [ ] Tài khoản `USER` thường gọi `GET /users` bị trả `403 resource_forbidden`, nhưng gọi `GET /auth/me`, `PATCH /auth/me`, `PATCH /auth/change-password`, `POST /auth/logout-all` thành công.
- [ ] Tài khoản `ADMIN` gọi CRUD `/users` thành công và bị chặn khi cố tự xóa chính mình.
- [ ] Sau `PATCH /auth/change-password` hoặc `POST /auth/logout-all`, toàn bộ refresh token cũ trả `401 invalid_refresh_token`.
