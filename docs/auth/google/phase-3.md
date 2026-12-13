# Phase 3 — Luồng Đăng nhập / Đăng ký Google, Callback Filter & One-Time Exchange

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ Google](./README.md) · [Tổng quan kiến trúc Google OAuth](./overview.md)

---

## 1. Mục tiêu

Hoàn thiện luồng lõi **Đăng nhập / Đăng ký bằng Google** trên Backend: xây dựng `OAuthCallbackExceptionFilter`, `OAuthService`, `OAuthController` (`GET /auth/oauth/:provider`, `GET /auth/oauth/:provider/callback`, `POST /auth/oauth/exchange`), xử lý phân giải tài khoản chống OWASP Pre-Account Takeover, tái sử dụng `AuthService.issueSessionForUser` để cấp `accessToken` + `HttpOnly Cookie` `refresh_token`, và thêm cron dọn `oauth_exchange_codes`.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- **Tuân thủ Rule 3 (không nuốt lỗi):** Toàn bộ `OAuthService` chỉ `throw ServerException`; việc chuyển ngoại lệ thành `302 Found` về `OAUTH_FRONTEND_CALLBACK_URL?status=error&...` cho 2 route redirect được đảm nhiệm bởi **`OAuthCallbackExceptionFilter`**.
- **Tương thích `ValidationPipe({ forbidNonWhitelisted: true })` với Google Callback:** Đọc từng tham số `@Query('code')`, `@Query('state')`, `@Query('error')` thay vì DTO để không bị lỗi `422` khi Google gửi kèm `scope`, `authuser`, `prompt`, `hd`.
- Gắn `@RawResponse()` cho 2 endpoint `302 Found` để `ResponseInterceptor` không bọc JSON, và gắn `noStoreCacheMiddleware` (`Cache-Control: no-store`) cho cả `AuthController` & `OAuthController` trong `AppModule`.

---

## 3. Checklist đầu việc chi tiết

### 3.1. `OAuthCallbackExceptionFilter` (`src/common/filter/oauth-callback-exception.filter.ts`)
- [x] **Xây dựng filter chuyển ngoại lệ route redirect về Frontend an toàn**
  - *Công việc:*
    - Ghi log đầy đủ ngữ cảnh (`requestId`, `method`, `url`, `errorCode`, `stack`, `cause`).
    - Luôn gọi `clearOAuthStateCookie(response, oauthStateCookieConfig)`.
    - Đọc `errorCode` từ `ServerException` (hoặc `ThrottlerException` → `too_many_requests`, fallback `oauth_provider_error`), `provider` từ `request.params.provider`, và `intent` từ `request.oauthIntent` (mặc định `OAuthIntent.LOGIN`).
    - Nếu `OAUTH_FRONTEND_CALLBACK_URL` đã cấu hình → `response.redirect(HttpStatus.FOUND, buildOAuthErrorRedirectUrl(...))`; nếu chưa cấu hình OAuth → trả JSON lỗi chuẩn tránh crash.
  - *Tác dụng:* Người dùng không bao giờ nhìn thấy màn hình JSON thô trên trình duyệt khi Google OAuth lỗi.

### 3.2. Mở rộng `UserService` & `AuthService`
- [x] **Thêm `createOAuthUser` vào `src/modules/user/user.service.ts`**
  - *Công việc:* Tạo `User` trong transaction với `password: null`, `emailVerifiedAt: new Date()`, `isActive: true`, `tokenVersion: INITIAL_TOKEN_VERSION`, `roles: [defaultUserRole]`, xử lý unique email qua `isUniqueViolation`.
- [x] **Mở `issueSessionForUser` trong `src/modules/auth/auth.service.ts`**
  - *Công việc:* Xuất phương thức `issueSessionForUser(manager, user): Promise<LoginSessionResult>` tái sử dụng trực tiếp `issueTokenPair` và `mapUserToResponseDto`.
  - *Tác dụng:* Giữ 100% thống nhất cơ chế phát hành `accessToken` (`tokenVersion`) và `refreshToken` giữa đăng nhập truyền thống và đăng nhập Google.

### 3.3. Xây dựng `OAuthService` (`src/modules/auth/oauth.service.ts`)
- [x] **Khởi tạo và xác thực `oauth_state` JWT**
  - *Công việc:*
    - `createOAuthAuthorization(provider, intent, userId?)`: sinh `state` + PKCE `S256`, dựng `authorizationUrl` qua `OAuthProviderService`, ký `OAuthStatePayload` bằng `OAUTH_STATE_SECRET` (TTL `600s`).
    - `verifyOAuthState(signedStateToken, returnedState, expectedProvider)`: verify chữ ký JWT, kiểm tra `tokenType === 'oauth_state'`, `provider === expectedProvider`, và `isSafeEqualString(payload.state, returnedState)`; sai/thiếu ném `OAUTH_INVALID_STATE`.
- [x] **Xử lý Callback `intent = 'login'` (Account Resolution & One-Time Exchange Code)**
  - *Công việc:*
    - Bắt `query.error` (vd `access_denied`) → ném `OAUTH_ACCESS_DENIED` (gắn `request.oauthIntent` từ state hợp lệ nếu có).
    - Đổi `code` + `codeVerifier` lấy `OAuthUserProfile` qua `OAuthProviderService`.
    - Trong `dataSource.transaction`:
      1. Tìm `OAuthAccount` theo `(provider, providerAccountId)` → kiểm tra `user.isActive`, cập nhật `providerEmail` nếu đổi.
      2. Nếu chưa có: yêu cầu `profile.email && profile.emailVerified === true` (sai → `OAUTH_EMAIL_NOT_VERIFIED`); tìm `User` theo `email`:
         - Nếu tồn tại `User`: kiểm tra `user.isActive`; nếu `user.emailVerifiedAt === null` → ném `OAUTH_EMAIL_ALREADY_REGISTERED` (chống Pre-Account Takeover); nếu đã xác minh → tạo `OAuthAccount` liên kết an toàn.
         - Nếu chưa tồn tại `User`: tạo mới qua `userService.createOAuthUser` và tạo `OAuthAccount`.
      3. Sinh `rawExchangeCode` (`32 bytes` `base64url`), lưu `OAuthExchangeCode` (`codeHash = hashToken(...)`, `expiresAt = now + 60s`, `consumedAt = null`).
    - Trả `buildOAuthLoginRedirectUrl(frontendCallbackUrl, provider, rawExchangeCode)`.
- [x] **Triển khai `exchangeCodeForSession(code)` & Cron dọn dẹp**
  - *Công việc:*
    - Trong transaction với khóa `pessimistic_write` trên `OAuthExchangeCode` theo `hashToken(code)`: kiểm tra tồn tại, `consumedAt === null`, chưa hết hạn → đánh dấu `consumedAt = new Date()`, nạp `User` kèm `roles.permissions`, kiểm tra `user.isActive` → gọi `authService.issueSessionForUser`.
    - Gắn `@Cron(OAUTH_EXCHANGE_CODE_CLEANUP_CRON)` xóa bản ghi hết hạn hoặc đã dùng.

### 3.4. DTO, `OAuthController` & Đăng ký Module
- [x] **Tạo `src/modules/auth/dto/exchange-oauth-code.dto.ts`**
  - *Công việc:* Validate `code` (`trim`, `@IsString`, `@IsNotEmpty`, `@MaxLength(128)`) với `VALIDATION_MESSAGE` i18n keys.
- [x] **Tạo `src/modules/auth/oauth.controller.ts`**
  - *Công việc:* Khai báo `POST exchange` (`@Public()`, `CookieCsrfGuard`, `AUTH_OAUTH_THROTTLE`, `setRefreshTokenCookie`), `GET :provider` (`@Public()`, `@RawResponse()`, `OAuthCallbackExceptionFilter`, `ParseOAuthProviderPipe`), và `GET :provider/callback` (`@Public()`, `@RawResponse()`, `OAuthCallbackExceptionFilter`, xóa ngay `oauth_state` cookie trước khi xử lý).
- [x] **Cập nhật `src/modules/auth/auth.module.ts` và `src/app.module.ts`**
  - *Công việc:* Đăng ký `OAuthAccount`, `OAuthExchangeCode`, `OAuthController`, `OAuthService`, `OAuthProviderService`, `GoogleOAuthClient`, `OAuthCallbackExceptionFilter` trong `AuthModule`; gắn `noStoreCacheMiddleware` cho `OAuthController` trong `AppModule`.

---

## 4. Danh sách file dự kiến tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/common/util/is-oauth-state-payload.util.ts` | Type guard kiểm tra payload `OAuthStatePayload` không dùng `any` |
| Mới | `src/common/filter/oauth-callback-exception.filter.ts` | Filter chuyển ngoại lệ route redirect về FE kèm `errorCode` |
| Mới | `src/modules/auth/dto/exchange-oauth-code.dto.ts` | DTO validate `{ code }` trên `POST /auth/oauth/exchange` |
| Mới | `src/modules/auth/oauth.service.ts` | Xử lý state, callback, account resolution, exchange & cron |
| Mới | `src/modules/auth/oauth.controller.ts` | Controller cho `/api/v1/auth/oauth/*` |
| Sửa | `src/common/interface/request-with-id.interface.ts` | Bổ sung `oauthIntent` & `params` phục vụ `OAuthCallbackExceptionFilter` |
| Sửa | `src/modules/user/user.service.ts` | Thêm `createOAuthUser` |
| Sửa | `src/modules/auth/auth.service.ts` | Mở `issueSessionForUser` tái sử dụng `issueTokenPair` |
| Sửa | `src/modules/auth/auth.module.ts` | Đăng ký OAuth entities, controller, services & Google client |
| Sửa | `src/app.module.ts` | Gắn `noStoreCacheMiddleware` cho `OAuthController` |

---

## 5. Tiêu chí hoàn thành Phase 3

- [x] `GET /api/v1/auth/oauth/google` redirect `302` sang Google kèm `code_challenge` (`S256`), `prompt=select_account`, `Cache-Control: no-store` và `Set-Cookie: oauth_state` (`HttpOnly`, `SameSite=Lax`).
- [x] Callback Google chứa thêm `scope`, `authuser`, `prompt` không bị `ValidationPipe` từ chối `422`; các lỗi (`access_denied`, sai `state`, `oauth_email_already_registered`, `user_deactivated`) đều xóa `oauth_state` cookie và redirect sạch về FE.
- [x] `POST /api/v1/auth/oauth/exchange` đổi thành công đúng 1 lần (bảo vệ bởi `CookieCsrfGuard`, đặt `HttpOnly Cookie` `refresh_token` + trả `{ accessToken, user }`), gọi lần 2 bị từ chối `401 invalid_oauth_exchange_code`.
- [x] `yarn lint` (`0 warnings, 0 errors`, 142 files) và `yarn build` pass sạch.
