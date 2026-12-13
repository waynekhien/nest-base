# Phase 2 — Hạ tầng OAuth dùng chung (PKCE, State Cookie, i18n) & Google OIDC Client

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ Google](./README.md) · [Tổng quan kiến trúc Google OAuth](./overview.md)

---

## 1. Mục tiêu

Xây dựng lớp hạ tầng OAuth thuần TypeScript dùng chung (PKCE `S256`, signed `HttpOnly` `oauth_state` cookie, `ParseOAuthProviderPipe`, hợp đồng `OAuthProviderClient`, registry `OAuthProviderService`, bộ mã lỗi & từ điển song ngữ `en`/`vi`) và triển khai hoàn chỉnh **`GoogleOAuthClient`** kết nối Google OAuth 2.0 / OpenID Connect bằng Node native `fetch` + Zod v4.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- Tuân thủ [AGENTS.md](../../../AGENTS.md):
  - **Cấm `any`:** Mọi JSON từ Google Token/UserInfo endpoint bắt buộc parse qua `unknown` + **Zod v4** schema.
  - **Mọi `try / catch` bắt buộc `throw`:** Mọi lỗi mạng/timeout (`AbortSignal.timeout`) hoặc lỗi phản hồi từ Google đều log ngữ cảnh (không log `client_secret` hay `access_token`) và `throw ServerException.fromErrorResponse(ERROR_RESPONSE.OAUTH_PROVIDER_ERROR, { cause: error })`.
- Thiết kế mở theo **Open/Closed Principle**: định nghĩa interface `OAuthProviderClient` để `GoogleOAuthClient` (và sau này `GitHubOAuthClient`) cắm trực tiếp vào `OAuthProviderService` mà không cần rẽ nhánh `if/else` theo từng nhà cung cấp.

---

## 3. Checklist đầu việc chi tiết

### 3.1. Hằng số Google, Rate Limits & Interfaces
- [x] **Mở rộng `src/common/constant/oauth.constant.ts`**
  - *Công việc:* Bổ sung hằng số giao thức dùng chung (`OAUTH_PKCE_METHOD_S256`, `OAUTH_STATE_BYTES = 32`, `OAUTH_CODE_VERIFIER_BYTES = 32`, `OAUTH_EXCHANGE_CODE_BYTES = 32`, `OAUTH_HTTP_TIMEOUT_MS = 10_000`, `OAUTH_STATE_JWT_TOKEN_TYPE = 'oauth_state'`, `OAUTH_EXCHANGE_CODE_MAX_LENGTH = 128`) và hằng số Google OIDC (`GOOGLE_AUTHORIZE_URL`, `GOOGLE_TOKEN_URL`, `GOOGLE_USERINFO_URL`, `GOOGLE_OAUTH_SCOPES = ['openid', 'email', 'profile']`, `GOOGLE_PROMPT_SELECT_ACCOUNT = 'select_account'`).
  - *Tác dụng:* Loại bỏ mọi magic string/number của giao thức Google OIDC.

- [x] **Cập nhật `src/common/constant/security.constant.ts`**
  - *Công việc:* Khai báo `AUTH_OAUTH_THROTTLE` (`20 req / 60s`), `AUTH_OAUTH_LINK_THROTTLE` (`10 req / 60s`), `AUTH_SET_PASSWORD_THROTTLE` (`5 req / 60s`) và `OAUTH_EXCHANGE_CODE_CLEANUP_CRON = '0 * * * *'`.
  - *Tác dụng:* Chuẩn hóa giới hạn tần suất và lịch dọn dẹp exchange code.

- [x] **Tạo các interface trong `src/common/interface/`**
  - *Công việc:*
    - `oauth-provider-config.interface.ts`: `OAuthProviderCredentials`, `OAuthStateCookieConfig`.
    - `oauth-state-payload.interface.ts`: `OAuthStatePayload` (`state`, `codeVerifier`, `intent`, `provider`, `userId?`, `tokenType: 'oauth_state'`).
    - `oauth-user-profile.interface.ts`: `OAuthUserProfile` (`provider`, `providerAccountId`, `email`, `emailVerified`, `name`, `avatarUrl?`).
    - `oauth-provider-client.interface.ts`: `OAuthProviderClient` (`readonly provider: OAuthProvider`, `isConfigured(): boolean`, `buildAuthorizationUrl(params): string`, `exchangeCodeForProfile(params): Promise<OAuthUserProfile>`).
  - *Tác dụng:* Chuẩn hóa hợp đồng giữa `OAuthService` và từng nhà cung cấp OAuth (Google hôm nay, GitHub về sau).

### 3.2. Tiện ích PKCE, State Cookie, Redirect URL & Pipe
- [x] **Tạo `src/common/util/oauth-pkce.util.ts`**
  - *Công việc:* Viết `generateRandomBase64UrlToken(byteLength)`, `derivePkceCodeChallenge(codeVerifier)` (`SHA-256` → `base64url`) và `isSafeEqualString(left, right)` (`timingSafeEqual`).
  - *Tác dụng:* Bảo mật sinh token và chống timing attack khi kiểm tra `state`.

- [x] **Tạo `src/common/util/oauth-state-cookie.util.ts`**
  - *Công việc:* Viết `resolveOAuthStateCookieConfig`, `setOAuthStateCookie`, `clearOAuthStateCookie`, `extractOAuthStateFromCookies`. Tự động hạ `AUTH_COOKIE_SAME_SITE = 'strict'` xuống **`'lax'`** (giữ `'lax'` hoặc `'none'` kèm `secure: true`) với `httpOnly: true`, `path: '/api/v1/auth/oauth'`, `maxAge: 600_000`.
  - *Tác dụng:* Đảm bảo trình duyệt luôn gửi cookie `oauth_state` khi Google redirect top-level GET về callback.

- [x] **Tạo `src/common/util/oauth-redirect-url.util.ts`**
  - *Công việc:* Viết `buildOAuthLoginRedirectUrl`, `buildOAuthLinkSuccessRedirectUrl`, `buildOAuthErrorRedirectUrl` chỉ dựa trên `OAUTH_FRONTEND_CALLBACK_URL` từ env.
  - *Tác dụng:* Ngăn chặn hoàn toàn Open Redirect.

- [x] **Tạo `src/common/pipe/parse-oauth-provider.pipe.ts`**
  - *Công việc:* Kiểm tra `:provider` thuộc `OAuthProvider`; sai ném `ERROR_RESPONSE.OAUTH_UNSUPPORTED_PROVIDER`.

### 3.3. Google OIDC Client & Provider Registry
- [x] **Xây dựng `src/modules/auth/google-oauth.client.ts` (implement `OAuthProviderClient`)**
  - *Công việc:*
    - Đọc `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` từ `ConfigService<EnvConfig, true>`.
    - `buildAuthorizationUrl({ state, codeChallenge })`: dựng URL tới `https://accounts.google.com/o/oauth2/v2/auth` kèm `response_type=code`, `scope=openid email profile`, `prompt=select_account`, `code_challenge`, `code_challenge_method=S256`, `state`, `redirect_uri`.
    - `exchangeCodeForProfile({ code, codeVerifier })`:
      1. `POST https://oauth2.googleapis.com/token` (`application/x-www-form-urlencoded`, timeout `10s`) → validate phản hồi bằng `googleTokenResponseSchema` (Zod v4).
      2. `GET https://openidconnect.googleapis.com/v1/userinfo` (`Authorization: Bearer ...`, timeout `10s`) → validate bằng `googleUserInfoSchema` (`sub`, `email`, `email_verified`, `name`, `picture`).
      3. Chuẩn hóa về `OAuthUserProfile` (`email = trim().toLowerCase()`, `emailVerified = data.email_verified === true`, `name` fallback phần trước `@` cắt tối đa `NAME_MAX_LENGTH`).
      4. Mọi lỗi mạng/HTTP/Zod đều bọc và `throw ServerException.fromErrorResponse(ERROR_RESPONSE.OAUTH_PROVIDER_ERROR, { cause: error })`.
  - *Tác dụng:* Tách gọn toàn bộ giao tiếp Google OIDC với độ an toàn kiểu 100%.

- [x] **Xây dựng `src/modules/auth/oauth-provider.service.ts`**
  - *Công việc:* Registry giữ danh sách `OAuthProviderClient` (khởi đầu với `GoogleOAuthClient`), cung cấp `getEnabledProviders()`, `getConfiguredClient(provider)` (chưa cấu hình → ném `ERROR_RESPONSE.OAUTH_PROVIDER_NOT_CONFIGURED`).
  - *Tác dụng:* Sẵn sàng cắm thêm `GitHubOAuthClient` sau này chỉ bằng 1 dòng đăng ký.

### 3.4. Mã lỗi, Thông điệp & Từ điển i18n (`en` / `vi`)
- [x] **Cập nhật `ServerExceptionType`, `ERROR_RESPONSE`, `RESPONSE_MESSAGE`, `VALIDATION_MESSAGE` và `en.translation.ts` / `vi.translation.ts`**
  - *Công việc:* Thêm toàn bộ 14 mã lỗi OAuth & password (Mục 7 của [overview.md](./overview.md)), 2 thông điệp thành công (`AUTH_SET_PASSWORD_SUCCESS`, `OAUTH_LINK_INIT_SUCCESS`), validation keys cho `ExchangeOAuthCodeDto` và bản dịch 1-1 cho cả Tiếng Anh (`en`) và Tiếng Việt (`vi`).
  - *Tác dụng:* Đảm bảo mọi phản hồi OAuth hỗ trợ song ngữ trọn vẹn.

---

## 4. Danh sách file dự kiến tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/common/interface/oauth-provider-client.interface.ts` | Hợp đồng `OAuthProviderClient` cho mọi nhà cung cấp |
| Mới | `src/common/interface/oauth-provider-config.interface.ts` | Interface cấu hình credentials & `oauth_state` cookie |
| Mới | `src/common/interface/oauth-state-payload.interface.ts` | Payload JWT `oauth_state` |
| Mới | `src/common/interface/oauth-user-profile.interface.ts` | Profile chuẩn hóa từ OAuth provider |
| Mới | `src/common/util/oauth-pkce.util.ts` | Sinh token ngẫu nhiên, PKCE `S256`, `timingSafeEqual` |
| Mới | `src/common/util/oauth-state-cookie.util.ts` | Quản lý `oauth_state` `HttpOnly Cookie` (`SameSite=Lax` safe) |
| Mới | `src/common/util/oauth-redirect-url.util.ts` | Dựng URL redirect về `OAUTH_FRONTEND_CALLBACK_URL` |
| Mới | `src/common/pipe/parse-oauth-provider.pipe.ts` | Validate `:provider` → `OAuthProvider` |
| Mới | `src/modules/auth/google-oauth.client.ts` | Google OIDC Client dùng native `fetch` + Zod v4 |
| Mới | `src/modules/auth/oauth-provider.service.ts` | Registry quản lý các `OAuthProviderClient` |
| Sửa | `src/modules/auth/auth.module.ts` | Đăng ký `GoogleOAuthClient` và `OAuthProviderService` |
| Sửa | `src/common/constant/oauth.constant.ts` | Bổ sung hằng số Google OIDC & giao thức chung |
| Sửa | `src/common/constant/security.constant.ts` | Bổ sung rate limits OAuth & cron dọn exchange codes |
| Sửa | `src/common/enum/server-exception-type.enum.ts` | Thêm 14 mã lỗi OAuth & password |
| Sửa | `src/common/constant/error-response.constant.ts` | Ánh xạ 14 mã lỗi sang HTTP status & translation keys |
| Sửa | `src/common/constant/response.constant.ts` | Thêm `AUTH_SET_PASSWORD_SUCCESS` & `OAUTH_LINK_INIT_SUCCESS` |
| Sửa | `src/common/constant/validation-message.constant.ts` | Thêm validation keys cho `ExchangeOAuthCodeDto` |
| Sửa | `src/common/i18n/en.translation.ts` & `vi.translation.ts` | Thêm đầy đủ bản dịch song ngữ `en` / `vi` |

---

## 5. Tiêu chí hoàn thành Phase 2

- [x] `en.translation.ts` và `vi.translation.ts` khớp 100% keys lúc biên dịch (`98` keys).
- [x] `GoogleOAuthClient` validate chặt mọi phản hồi bằng Zod v4, không có `any`, luôn có timeout và bọc `{ cause }`.
- [x] `resolveOAuthStateCookieConfig` tự động chuyển `sameSite: 'strict'` → `'lax'`.
- [x] `yarn lint` (`0 warnings, 0 errors`, 137 files) và `yarn build` pass sạch.
