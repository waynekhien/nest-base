# Phase 1 — Database Migrations & Vá điểm khuyết hiện tại

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Hoàn thiện nền tảng database để dự án chạy được trên DB trắng với `DB_SYNCHRONIZE=false` qua TypeORM Migrations, và xử lý dứt điểm các lỗi/rủi ro bảo mật tiềm ẩn phát hiện trong code hiện tại.

---

## 2. Checklist đầu việc & tác dụng

- [x] **Thiết lập TypeORM `DataSource` và Migration khởi tạo**
  - *Đã làm:* Tách `databaseConnectionEnvSchema` + `loadEnvFileIfExists()` trong `src/config/env.validation.ts`; tạo `src/database/data-source.ts`; tạo `src/database/migrations/1764576000000-init-users-and-refresh-tokens.ts`; thêm scripts `migration:create`, `migration:generate`, `migration:run`, `migration:revert`, `migration:show` vào `package.json`.
  - *Tác dụng:* Khởi tạo schema `users` & `refresh_tokens` chuẩn trên DB mới với `DB_SYNCHRONIZE=false`, kiểm soát lịch sử thay đổi schema và rollback an toàn.

- [x] **Thu hồi Refresh Token khi đổi mật khẩu hoặc khóa tài khoản**
  - *Đã làm:* Đăng ký `RefreshToken` trong `src/modules/user/user.module.ts`, inject `DataSource` vào `src/modules/user/user.service.ts` và revoke toàn bộ refresh token đang hoạt động trong cùng transaction khi `update` thay đổi `password` hoặc đặt `isActive = false`.
  - *Tác dụng:* Đá ngay các phiên cũ trên thiết bị khác, tránh refresh token cũ tiếp tục cấp lại access token sau khi đổi mật khẩu hoặc khóa tài khoản.

- [x] **Sửa Partial Update & hỗ trợ xóa `description` về `null`**
  - *Đã làm:* Cập nhật `description?: string | null` (`nullable: true`) trong `src/modules/user/dto/create-user.dto.ts`; thay `Object.assign` trong `UserService.update` bằng gán tường minh các field khác `undefined`.
  - *Tác dụng:* Tránh lỗi ghi đè `undefined` khi dùng `target: ES2023` (`useDefineForClassFields`) và cho phép truyền `{ "description": null }` để xóa mô tả.

- [x] **Bỏ bọc JSON cho HTTP `204 No Content`**
  - *Đã làm:* Kiểm tra `response.statusCode === HttpStatus.NO_CONTENT` trong `src/common/interceptor/response.interceptor.ts`.
  - *Tác dụng:* `POST /auth/logout`, `DELETE /users/:id` và các endpoint `204` về sau trả về đúng chuẩn HTTP `204` với body rỗng hoàn toàn.

- [x] **Gỡ `enableImplicitConversion: true` & bật Graceful Shutdown**
  - *Đã làm:* Bỏ `transformOptions: { enableImplicitConversion: true }` khỏi global `ValidationPipe` và thêm `app.enableShutdownHooks()` trong `src/main.ts`.
  - *Tác dụng:* Chặn lỗi ép kiểu ngầm (như `"false"` → `true` với `@IsBoolean()`), đồng thời đóng sạch HTTP server và kết nối PostgreSQL khi nhận `SIGTERM`/`SIGINT`.

---

## 3. Danh sách file đã thay đổi

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/database/data-source.ts` | Cấu hình TypeORM `DataSource` cho CLI migration |
| Mới | `src/database/migrations/1764576000000-init-users-and-refresh-tokens.ts` | Migration khởi tạo bảng `users` và `refresh_tokens` |
| Sửa | `src/config/env.validation.ts` | Tách validate DB env & thêm `loadEnvFileIfExists` |
| Sửa | `src/common/interceptor/response.interceptor.ts` | Không bọc response body khi HTTP status là `204 No Content` |
| Sửa | `src/main.ts` | Bỏ `enableImplicitConversion`, bật `enableShutdownHooks()` |
| Sửa | `src/modules/user/dto/create-user.dto.ts` | Cho phép `description` nhận `null` (`nullable: true`) |
| Sửa | `src/modules/user/user.module.ts` | Đăng ký thêm `RefreshToken` entity cho `UserModule` |
| Sửa | `src/modules/user/user.service.ts` | Cập nhật trường tường minh và thu hồi refresh token trong transaction |
| Sửa | `package.json` | Thêm các script `migration:*` |

---

## 4. Lệnh CLI mới

```bash
yarn migration:show
yarn migration:run
yarn migration:revert
yarn migration:generate src/database/migrations/<ten-migration>
yarn migration:create src/database/migrations/<ten-migration>
```

---

## 5. Kết quả kiểm chứng

- [x] `yarn lint` (`oxlint --type-aware`): `0 warnings, 0 errors`
- [x] `yarn tsc --noEmit`: `0 errors`
- [x] `yarn build`: thành công
- [x] `migration:show` → `migration:run` → `migration:generate --check` (`No changes in database schema were found`) → `migration:revert` → `migration:run` trên DB trắng PostgreSQL 17 với `DB_SYNCHRONIZE=false`
- [x] HTTP runtime end-to-end: `GET /health`, `POST /auth/login`, `GET /users?page=1&pageSize=5`, từ chối `isActive: "false"` (`422`), xóa `description: null` (`200`), revoke token sau đổi mật khẩu & deactivate (`401`), `POST /auth/logout` & `DELETE /users/:id` trả `204` body rỗng
