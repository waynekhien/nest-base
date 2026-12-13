# Tiến độ phát triển — `nest-base` (Đăng nhập & Liên kết bằng Google OAuth 2.0 / OIDC)

File tổng dùng để theo dõi tiến độ triển khai tính năng **Đăng nhập, Đăng ký, Liên kết và Hủy liên kết tài khoản bằng Google (OAuth 2.0 / OpenID Connect)** cùng lớp nền tảng OAuth dùng chung cho module `Auth` trên Backend `nest-base`.

Quy ước trạng thái:
- `[x]` — Đã hoàn thành và kiểm chứng
- `[ ]` — Chưa thực hiện

Xem tài liệu kiến trúc tổng quan, sơ đồ luồng, đặc tả API và mã lỗi tại [overview.md](./overview.md).

Liên kết liên quan:
- Tiến độ nền tảng Auth cốt lõi: [docs/auth/README.md](../README.md)
- Tài liệu tích hợp GitHub OAuth 2.0 (tái sử dụng nền tảng OAuth): [docs/auth/github/README.md](../github/README.md)

---

## Tổng quan các Phase

- [x] [Phase 1 — Cơ sở dữ liệu OAuth, Cập nhật `users`, Migration & Biến môi trường Google](./phase-1.md)
- [x] [Phase 2 — Hạ tầng OAuth dùng chung (PKCE, State Cookie, i18n) & Google OIDC Client](./phase-2.md)
- [x] [Phase 3 — Luồng Đăng nhập / Đăng ký Google, Callback Filter & One-Time Exchange](./phase-3.md)
- [x] [Phase 4 — Quản lý Liên kết Google (`link` / `unlink`) & Thiết lập mật khẩu OAuth-only](./phase-4.md)
- [x] [Phase 5 — Cấu hình Google Cloud Console, Swagger, Hardening & Kiểm chứng E2E](./phase-5.md) *(hoàn tất phần BE; còn kiểm thử trình duyệt cùng FE + Google Console thật)*

---

## Chi tiết nhanh theo từng Phase

### Phase 1 — Cơ sở dữ liệu OAuth, Cập nhật `users`, Migration & Biến môi trường Google ([chi tiết](./phase-1.md))
- [x] Tạo enum `OAuthProvider` (`google`, `github` — sẵn sàng mở rộng đa provider) và `OAuthIntent` (`login`, `link`) trong `src/common/enum/`
- [x] Cập nhật `User` entity (`password: string | null`, cột generated `hasPassword: boolean`, `emailVerifiedAt: Date | null`, quan hệ `oauthAccounts`) và bổ sung `hasPassword` vào `UserResponseDto` + `mapUserToResponseDto`
- [x] Tạo entity `OAuthAccount` (`oauth_accounts` với 2 unique constraints `(provider, providerAccountId)` và `(userId, provider)`) và `OAuthExchangeCode` (`oauth_exchange_codes` lưu hash SHA-256 hạn 60s)
- [x] Tạo & chạy TypeORM migration cập nhật bảng `users` và tạo mới 2 bảng `oauth_accounts`, `oauth_exchange_codes`
- [x] Mở rộng `src/config/env.validation.ts` và `.env.example` cho `OAUTH_STATE_SECRET`, `OAUTH_FRONTEND_CALLBACK_URL`, `OAUTH_STATE_COOKIE_NAME` và nhóm all-or-nothing `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`

### Phase 2 — Hạ tầng OAuth dùng chung & Google OIDC Client ([chi tiết](./phase-2.md))
- [x] Khai báo hằng số OAuth & Google (`src/common/constant/oauth.constant.ts`), rate limits (`security.constant.ts`) và interfaces chuẩn (`src/common/interface/oauth-*.interface.ts`)
- [x] Xây dựng tiện ích PKCE `S256` & `oauth_state` signed `HttpOnly Cookie` (`oauth-pkce.util.ts`, `oauth-state-cookie.util.ts` tự hạ `SameSite=Strict` → `Lax`, `oauth-redirect-url.util.ts`)
- [x] Tạo `ParseOAuthProviderPipe` kiểm tra chặt `:provider` và `GoogleOAuthClient` (`src/modules/auth/google-oauth.client.ts`) dùng Node native `fetch` + `AbortSignal.timeout` + Zod v4 validation (`openid email profile`, `prompt=select_account`, kiểm tra `email_verified === true`)
- [x] Bổ sung bộ mã lỗi OAuth & password (`ServerExceptionType`, `ERROR_RESPONSE`), thông điệp thành công (`RESPONSE_MESSAGE`) và từ điển song ngữ `en` / `vi`

### Phase 3 — Luồng Đăng nhập / Đăng ký Google, Callback Filter & One-Time Exchange ([chi tiết](./phase-3.md))
- [x] Tạo `OAuthCallbackExceptionFilter` (`src/common/filter/oauth-callback-exception.filter.ts`) bắt mọi lỗi ở 2 route redirect, xóa `oauth_state` cookie, ghi log chuẩn và redirect về `OAUTH_FRONTEND_CALLBACK_URL` kèm `errorCode`
- [x] Xây dựng `OAuthService` & `OAuthController` (`@Controller('auth/oauth')`) đăng ký cùng `noStoreCacheMiddleware` trong `AppModule`
- [x] Triển khai `GET /api/v1/auth/oauth/:provider` (hoạt động cho `google`, `302 Found`, `@RawResponse()`) sinh `state` + PKCE `S256` + `oauth_state` cookie
- [x] Triển khai `GET /api/v1/auth/oauth/:provider/callback` (`302 Found`, `@RawResponse()`, không bị `forbidNonWhitelisted` chặn extra query params của Google như `scope`, `authuser`, `prompt`, `hd`) xử lý Account Resolution chống OWASP Pre-Account Takeover và cấp One-Time Exchange Code (60s)
- [x] Triển khai `POST /api/v1/auth/oauth/exchange` (`@Public()`, `CookieCsrfGuard`, `pessimistic_write`) đổi mã lấy `{ accessToken, user }` + `HttpOnly Cookie` `refresh_token` và cron dọn `oauth_exchange_codes`

### Phase 4 — Quản lý Liên kết Google & Thiết lập mật khẩu OAuth-only ([chi tiết](./phase-4.md))
- [x] Triển khai `GET /api/v1/auth/oauth/providers` (public) trả danh sách provider đang bật trên server
- [x] Triển khai `GET /api/v1/auth/oauth/accounts` (Bearer JWT) trả danh sách tài khoản liên kết (`ConnectedOAuthAccountResponseDto[]`)
- [x] Triển khai `POST /api/v1/auth/oauth/:provider/link` (Bearer JWT) đặt `oauth_state` cookie (`intent: 'link'`, `userId`) và trả `{ authorizationUrl }`
- [x] Triển khai `DELETE /api/v1/auth/oauth/:provider` (Bearer JWT, khóa `pessimistic_write` trên `User`) chặn hủy phương thức đăng nhập duy nhất (`400 oauth_cannot_unlink_last_method`)
- [x] Triển khai `POST /api/v1/auth/set-password` (Bearer JWT, `5 req/phút`) cho tài khoản Google-only (`hasPassword === false`), đồng thời hardening `POST /auth/login` (dummy bcrypt khi `password === null`) và `PATCH /auth/change-password` (`400 password_not_set`)

### Phase 5 — Cấu hình Google Cloud Console, Swagger, Hardening & Kiểm chứng E2E ([chi tiết](./phase-5.md))
- [x] Hoàn thiện Swagger decorators cho toàn bộ API OAuth & `POST /auth/set-password` và cập nhật `nest-base/README.md`
- [x] Rà soát toàn diện checklist bảo mật OAuth & 5 nguyên tắc `AGENTS.md` (`yarn lint`, `yarn build`, kiểm thử HTTP tự động BE + Swagger + i18n + cron)
- [ ] Kiểm thử trình duyệt End-to-End Google OAuth cùng Frontend `react-project-base` với Google Cloud Console thật *(chờ hoàn tất FE)*
