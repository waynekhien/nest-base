# Phase 4 — Quản lý Liên kết Google (`link` / `unlink`) & Thiết lập mật khẩu OAuth-only

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ Google](./README.md) · [Tổng quan kiến trúc Google OAuth](./overview.md)

---

## 1. Mục tiêu

Hoàn thiện các API quản lý liên kết Google cho người dùng đã đăng nhập (`GET /auth/oauth/providers`, `GET /auth/oauth/accounts`, `POST /auth/oauth/:provider/link`, `DELETE /auth/oauth/:provider`) và hoàn tất vòng đời mật khẩu cho tài khoản tạo qua Google (`POST /auth/set-password`, bảo vệ `POST /auth/login` và `PATCH /auth/change-password` khi `users.password === null`).

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- **Không truyền `accessToken` lên URL:** Luồng liên kết bắt đầu bằng `POST /api/v1/auth/oauth/google/link` (có `JwtAuthGuard`), BE đặt `oauth_state` cookie (`intent: 'link'`, `userId`) rồi trả JSON `{ authorizationUrl }`.
- **Chống tự khóa tài khoản (Lockout Prevention):** `DELETE /api/v1/auth/oauth/google` khóa `pessimistic_write` trên `User` trong transaction trước khi kiểm tra `user.hasPassword || linkedAccounts.length >= 2`.
- **Chống Timing Attack & Email Enumeration:** Trong `POST /auth/login`, khi `user.password === null`, vẫn chạy `verifyPassword(loginDto.password, DUMMY_BCRYPT_HASH)` rồi trả `401 invalid_credentials`.

---

## 3. Checklist đầu việc chi tiết

### 3.1. DTOs Quản lý Liên kết & Thiết lập Mật khẩu
- [x] **Tạo các DTO trong `src/modules/auth/dto/`**
  - `oauth-providers-response.dto.ts`: `{ providers: OAuthProvider[] }`
  - `connected-oauth-account-response.dto.ts`: `{ provider: OAuthProvider; email: string | null; connectedAt: Date }`
  - `oauth-link-init-response.dto.ts`: `{ authorizationUrl: string }`
  - `set-password.dto.ts`: `{ newPassword: string }` gắn `@IsValidPassword()`

### 3.2. Endpoints Quản lý Liên kết (`OAuthService` & `OAuthController`)
- [x] **Triển khai `GET /api/v1/auth/oauth/providers`**
  - *Công việc:* `@Public()`, khai báo **trước** `:provider` trong `OAuthController`; trả `{ providers: oauthProviderService.getEnabledProviders() }`.
- [x] **Triển khai `GET /api/v1/auth/oauth/accounts`**
  - *Công việc:* `@ApiBearerAuth()`, khai báo **trước** `:provider`; truy vấn `oauth_accounts` của `user.id` sắp xếp tăng dần theo `provider`, không trả `providerAccountId`.
- [x] **Triển khai `POST /api/v1/auth/oauth/:provider/link` & nhánh `intent = 'link'` trong callback**
  - *Công việc:*
    - Endpoint `POST :provider/link` (`@ApiBearerAuth()`, `AUTH_OAUTH_LINK_THROTTLE`, `@HttpCode(HttpStatus.OK)`, `@ResponseMessage(RESPONSE_MESSAGE.OAUTH_LINK_INIT_SUCCESS)`): kiểm tra provider đã bật và user chưa liên kết provider này (`409 oauth_provider_already_linked`), đặt `oauth_state` cookie (`intent: 'link'`, `userId`) và trả `{ authorizationUrl }`.
    - Trong `OAuthService.handleCallback` khi `intent === OAuthIntent.LINK`: chạy transaction kiểm tra `user.isActive`, kiểm tra `(provider, providerAccountId)` chưa thuộc user khác (`409 oauth_account_already_linked`), kiểm tra chưa có tài khoản khác cùng `provider` (`409 oauth_provider_already_linked`), lưu `OAuthAccount` (và cập nhật `emailVerifiedAt` nếu trùng `user.email` & `emailVerified`), rồi redirect về `${OAUTH_FRONTEND_CALLBACK_URL}?intent=link&provider=google&status=linked`.
- [x] **Triển khai `DELETE /api/v1/auth/oauth/:provider`**
  - *Công việc:* `@ApiBearerAuth()`, `AUTH_OAUTH_LINK_THROTTLE`, `@HttpCode(HttpStatus.NO_CONTENT)`; khóa `pessimistic_write` trên `User`, kiểm tra tồn tại liên kết (`404 oauth_account_not_linked`), kiểm tra còn phương thức khác (`!user.hasPassword && linkedAccounts.length <= 1` → `400 oauth_cannot_unlink_last_method`), rồi xóa bản ghi `OAuthAccount`.

### 3.3. Thiết lập Mật khẩu & Hardening `login` / `change-password`
- [x] **Hardening `AuthService.login` và `AuthService.changePassword`**
  - *Công việc:*
    - `login`: `if (!user || user.password === null)` → `verifyPassword(..., DUMMY_BCRYPT_HASH)` → `401 invalid_credentials`.
    - `changePassword`: nếu `user.password === null` → `400 password_not_set`.
- [x] **Triển khai `POST /api/v1/auth/set-password`**
  - *Công việc:*
    - `UserService.setInitialPassword(id, newPassword)`: transaction + khóa `pessimistic_write` trên `User`; nếu `user.hasPassword` → `400 password_already_set`; cập nhật hash bcrypt, nạp lại user kèm `roles.permissions` và trả `UserResponseDto`.
    - `AuthController.setPassword`: `@Throttle({ default: AUTH_SET_PASSWORD_THROTTLE })`, `@Post('set-password')`, `@HttpCode(HttpStatus.OK)`, `@ApiBearerAuth()`, `@ResponseMessage(RESPONSE_MESSAGE.AUTH_SET_PASSWORD_SUCCESS)`.

---

## 4. Danh sách file dự kiến tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/modules/auth/dto/oauth-providers-response.dto.ts` | DTO danh sách provider đang bật |
| Mới | `src/modules/auth/dto/connected-oauth-account-response.dto.ts` | DTO tài khoản liên kết |
| Mới | `src/modules/auth/dto/oauth-link-init-response.dto.ts` | DTO `{ authorizationUrl }` |
| Mới | `src/modules/auth/dto/set-password.dto.ts` | DTO `newPassword` với `@IsValidPassword()` |
| Sửa | `src/modules/auth/oauth.service.ts` | Thêm `getEnabledProviders`, `getConnectedAccounts`, `initAccountLink`, xử lý `intent: 'link'`, `unlinkAccount` |
| Sửa | `src/modules/auth/oauth.controller.ts` | Thêm `GET providers`, `GET accounts`, `POST :provider/link`, `DELETE :provider` |
| Sửa | `src/modules/user/user.service.ts` | Thêm `setInitialPassword` |
| Sửa | `src/modules/auth/auth.service.ts` | Hardening `login`/`changePassword` và thêm `setPassword` |
| Sửa | `src/modules/auth/auth.controller.ts` | Thêm `POST /api/v1/auth/set-password` |

---

## 5. Tiêu chí hoàn thành Phase 4

- [x] Route tĩnh `GET /auth/oauth/providers` và `GET /auth/oauth/accounts` hoạt động chính xác, không trùng khớp nhầm `:provider`.
- [x] Liên kết Google vào user đã đăng nhập thành công (kể cả khác email gốc); trùng user khác trả `302 oauth_account_already_linked`; trùng provider trả `409 oauth_provider_already_linked`; hủy liên kết cuối cùng khi chưa có mật khẩu trả `400 oauth_cannot_unlink_last_method`.
- [x] Tài khoản Google-only gọi `POST /auth/login` trả `401 invalid_credentials`, gọi `PATCH /auth/change-password` trả `400 password_not_set`, gọi `POST /auth/set-password` trả `200` (`hasPassword: true`, gọi lại trả `400 password_already_set`), sau đó hủy liên kết Google (`204`) và đăng nhập lại bằng mật khẩu mới (`200`).
- [x] `yarn lint` (`0 warnings, 0 errors`, 146 files) và `yarn build` pass sạch.
