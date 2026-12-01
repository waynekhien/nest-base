# Phase 2 — Phân quyền RBAC động & Mở rộng Auth

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Xây dựng hệ thống phân quyền RBAC động chuẩn hóa (tách bảng `roles` và `permissions` qua bảng nối `role_permissions` và `user_roles`), cung cấp API quản lý vai trò/quyền, áp dụng phân quyền chi tiết cho `UserController` kèm bộ lọc tìm kiếm, và hoàn thiện các endpoint xác thực & quản lý tài khoản cá nhân.

---

## 2. Quyết định thiết kế đã chốt

- [x] **Đăng ký công khai (`POST /auth/register`):** Mở public, luôn gán vai trò mặc định `user` và trả cặp `accessToken`/`refreshToken` + `user`.
- [x] **Mô hình phân quyền:** RBAC động tách bảng `roles` & `permissions` (`ManyToMany` qua `user_roles` và `role_permissions`), nạp quyền trực tiếp từ DB trong `JwtAccessStrategy` nên thay đổi quyền có hiệu lực ngay lập tức không cần chờ access token hết hạn.
- [x] **Bộ lọc `GET /users`:** Hỗ trợ `search` (email/name), `isActive` và `role` trên `FindUsersQueryDto`.

---

## 3. Checklist đầu việc & tác dụng

### 3.1. Mô hình dữ liệu RBAC động & Migration
- [x] Tạo `src/common/constant/rbac.constant.ts`, `src/common/enum/permission-code.enum.ts` và bổ sung mã lỗi RBAC/Auth vào `server-exception-type.enum.ts` & `error-response.constant.ts`.
- [x] Tạo entity `Permission` (`permissions`), `Role` (`roles` ↔ `role_permissions`) và cập nhật `User` (`users` ↔ `user_roles`).
- [x] Tạo migration `src/database/migrations/1796132208914-add-rbac-roles-and-permissions.ts` tạo 4 bảng RBAC, khởi tạo 9 quyền hệ thống (`users.*`, `roles.*`, `permissions.read`), 2 vai trò hệ thống (`admin`, `user`), gán toàn bộ quyền cho `admin` và tự động backfill vai trò `user` cho các tài khoản có sẵn.
- [x] Cập nhật `UserResponseDto` và `mapUserToResponseDto` trả thêm `roles: string[]` và `permissions: string[]`.

### 3.2. RBAC Decorators, Guard & Strategy
- [x] Tạo `@Roles(...roles)` (`src/common/decorator/roles.decorator.ts`) và `@RequirePermissions(...permissions)` (`src/common/decorator/permissions.decorator.ts`).
- [x] Tạo `RbacGuard` (`src/common/guard/rbac.guard.ts`) và đăng ký làm global `APP_GUARD` ngay sau `JwtAuthGuard` trong `src/app.module.ts`.
- [x] Cập nhật `JwtAccessStrategy` load `relations: { roles: { permissions: true } }` trên mỗi request đã xác thực.

### 3.3. Module quản lý vai trò & quyền (`RoleModule` — prefix `/admin`)
- [x] Xây dựng `src/modules/role/` (`role.module.ts`, `role.controller.ts`, `role.service.ts`, DTOs):
  - `GET /admin/roles/permissions` (`permissions.read`) — danh sách quyền hệ thống.
  - `GET /admin/roles`, `GET /admin/roles/:id` (`roles.read`) — xem danh sách & chi tiết vai trò.
  - `POST /admin/roles` (`roles.create`) — tạo vai trò tùy chỉnh và gán danh sách `permissionCodes`.
  - `PATCH /admin/roles/:id` (`roles.update`) — cập nhật tên, mô tả và quyền cho vai trò (chặn sửa quyền của vai trò `admin` hệ thống).
  - `DELETE /admin/roles/:id` (`roles.delete`) — xóa vai trò tùy chỉnh (chặn xóa các vai trò `isSystem: true`).

### 3.4. Bảo vệ & mở rộng `UserModule` (prefix `/admin`)
- [x] Gắn `@RequirePermissions` chi tiết cho từng endpoint trong `UserController` (`users.create`, `users.read`, `users.update`, `users.delete`) và cập nhật Swagger (`401`/`403`).
- [x] Chặn người dùng tự xóa tài khoản của chính mình ở `DELETE /admin/users/:id` (`400 cannot_delete_self`).
- [x] Bổ sung `roleCodes` vào `CreateUserDto`/`UpdateUserDto` (mặc định `['user']` khi tạo mới).
- [x] Tạo `FindUsersQueryDto` hỗ trợ `search` (escape wildcard `ILIKE`), `isActive` (`'true'`/`'false'` tường minh) và `role` (giữ đầy đủ danh sách vai trò của user đa vai trò).

### 3.5. Mở rộng `AuthModule` & phân tách prefix `/admin` – `/public`
- [x] Cấu hình `RouterModule` trong `src/app.module.ts` kèm hằng số `API_ROUTE_PREFIX` (`src/common/constant/route-prefix.constant.ts`): `/admin/*` (`users`, `roles`), `/public/*` (`health` và các module public), còn `/auth/*` giữ dùng chung.
- [x] `POST /auth/register` (`@Public()`, `201 Created`): tạo user mới với vai trò mặc định `user` và trả `LoginResponseDto` trong cùng transaction.
- [x] `POST /auth/logout-all` (`204 No Content`): thu hồi toàn bộ refresh token đang hoạt động của user hiện tại.
- [x] `PATCH /auth/change-password` (`204 No Content`): xác thực mật khẩu hiện tại, cập nhật mật khẩu mới và thu hồi toàn bộ refresh token cũ trong cùng transaction.
- [x] `PATCH /auth/me` (`200 OK`): cho phép user tự cập nhật `name` và `description` (hỗ trợ `null`).

---

## 4. Kết quả kiểm chứng

- [x] `yarn lint` (`oxlint --type-aware`): `0 warnings, 0 errors` (87 files)
- [x] `yarn tsc --noEmit`: `0 errors`
- [x] `yarn build`: thành công
- [x] Migration `1796132208914-add-rbac-roles-and-permissions`: `run` → `--check` (`No changes in database schema were found`) → `revert` → backfill user cũ + `run` lại thành công
- [x] HTTP runtime end-to-end (10 kịch bản): `register` + chống leo thang quyền (`422`), duplicate (`409`), chặn `user` thường (`403`), `PATCH /auth/me`, `PATCH /auth/change-password` + revoke token, `POST /auth/logout-all`, RBAC động có hiệu lực ngay không cần login lại, bảo vệ system role (`400`), bộ lọc `GET /users` (`search`, `isActive`, `role`), chặn tự xóa chính mình (`400`)
