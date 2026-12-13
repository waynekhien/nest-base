# Tài liệu Tổng quan — Đăng nhập & Liên kết Google OAuth 2.0 / OIDC (BE)

Tài liệu đặc tả kiến trúc, mô hình dữ liệu dùng chung cho OAuth, quy trình xác thực Google OpenID Connect (OIDC), chính sách bảo mật, hợp đồng API và mã lỗi cho tính năng **Đăng nhập, Đăng ký, Liên kết và Hủy liên kết bằng Google** trong `nest-base` (NestJS 12, ESM `nodenext`, TypeScript 6, PostgreSQL + TypeORM).

> **Quan hệ với tài liệu GitHub ([docs/auth/github/overview.md](../github/overview.md)):**
> Bộ tài liệu `google/` đồng thời thiết kế **lớp nền tảng OAuth đa nhà cung cấp** (`oauth_accounts`, `oauth_exchange_codes`, `OAuthController`, `OAuthService`, `OAuthCallbackExceptionFilter`, `POST /auth/set-password`). Khi triển khai tiếp [GitHub OAuth](../github/overview.md), toàn bộ hạ tầng này được tái sử dụng 100%, chỉ cần bổ sung cấu hình env `GITHUB_*` và `GitHubOAuthClient`.

---

## 1. Mục tiêu, Phạm vi & Quyết định kiến trúc

### 1.1 Phạm vi tính năng (Scope)
- **Đăng nhập / Đăng ký tự động qua Google:** Người dùng mới có thể tạo tài khoản bằng Google (không cần đặt mật khẩu ngay, gán mặc định vai trò `user`); người dùng đã liên kết Google sẽ đăng nhập trực tiếp vào tài khoản hiện hữu.
- **Liên kết & Hủy liên kết tài khoản Google:** Người dùng đã đăng nhập có thể kết nối thêm tài khoản Google trong trang Hồ sơ (`/account`), xem email Google + ngày liên kết và hủy liên kết an toàn (ngăn tự khóa tài khoản).
- **Thiết lập mật khẩu cho tài khoản OAuth-only:** Cho phép người dùng đăng ký qua Google đặt mật khẩu đăng nhập cục bộ lần đầu (`POST /api/v1/auth/set-password`), đồng thời bảo vệ `POST /auth/login` và `PATCH /auth/change-password` khi `users.password === null`.
- **Đa ngôn ngữ (`i18n`):** Toàn bộ thông báo thành công/lỗi hỗ trợ `en` (mặc định) và `vi` qua header `Accept-Language`.

### 1.2 Ngoài phạm vi (Non-Goals)
- **Không lưu Google Access/Refresh Token vào DB** (*Data Minimization* — hệ thống chỉ dùng Google để xác thực danh tính, không gọi Google API thay mặt người dùng sau khi đăng nhập).
- **Không đồng bộ `picture` (avatar URL) từ Google** trong phạm vi này (tách riêng cho module Ảnh đại diện / Media Upload; giữ sẵn trường optional `avatarUrl` trên interface nội bộ để dễ mở rộng sau).
- **Không phụ thuộc Redis hay `express-session`:** Dùng signed `HttpOnly Cookie` (`oauth_state`) ngắn hạn kết hợp bảng `oauth_exchange_codes` trên PostgreSQL.

### 1.3 Tại sao chọn Backend-Driven Authorization Code + PKCE (`S256`) + One-Time Exchange Code?
1. **Bảo vệ `GOOGLE_CLIENT_SECRET` tuyệt đối ở Backend:** Confidential Client trên server, Frontend không lưu bất kỳ Client ID/Secret nào.
2. **Tương thích tuyệt đối với `HttpOnly Cookie` + In-Memory `accessToken`:**
   - Sau khi Google callback về BE, BE **không bao giờ** đính kèm `accessToken` hay `refreshToken` lên URL redirect về FE.
   - BE phát hành **One-Time Exchange Code** ngẫu nhiên (hạn **60 giây**, lưu hash SHA-256, khóa `pessimistic_write` khi tiêu thụ) rồi redirect về FE. FE gọi `POST /api/v1/auth/oauth/exchange` (có `CookieCsrfGuard`) để nhận `{ accessToken, user }` + `HttpOnly Cookie` `refresh_token` đồng nhất với `POST /api/v1/auth/login`.
3. **Liên kết tài khoản an toàn không truyền JWT qua URL:**
   - Vì `accessToken` lưu trong RAM của SPA, FE gọi `POST /api/v1/auth/oauth/google/link` bằng `Authorization: Bearer` → BE xác thực `JwtAuthGuard`, đặt cookie `oauth_state` (`intent: 'link'`, `userId`) và trả JSON `{ authorizationUrl }` để FE điều hướng trình duyệt.

### 1.4 Tại sao tự viết `GoogleOAuthClient` bằng Node native `fetch` + Zod v4 thay vì `passport-google-oauth20`?
- **Zero dependency mới & 100% Native ESM (`nodenext`):** `nest-base` dùng Node 24 + TypeScript 6 + `zod` v4. `passport-google-oauth20` đóng gói CJS cũ, `@types` yếu (dễ vi phạm luật cấm `any`), không tích hợp PKCE `S256` gọn và cần `express-session` khi bật `state`.
- **Kiểm soát chặt chẽ timeout & dữ liệu:** Mọi HTTP request tới Google gắn `AbortSignal.timeout(10_000)` và validate JSON bằng Zod v4 (kiểm tra rõ `sub`, `email`, `email_verified === true`, `name`).

---

## 2. Sơ đồ luồng Google OAuth 2.0 / OIDC

### 2.1 Luồng Đăng nhập / Đăng ký Google (`intent = 'login'`)

```mermaid
sequenceDiagram
  autonumber
  actor User as Trình duyệt / FE (SPA)
  participant BE as nest-base (OAuthController/Service)
  participant DB as PostgreSQL
  participant Google as Google OAuth / OIDC

  User->>BE: GET /api/v1/auth/oauth/google (Top-level navigation)
  BE->>BE: Sinh state (32B), PKCE codeVerifier + codeChallenge (S256)<br/>Ký JWT oauth_state (intent: 'login', provider: 'google', 10m)
  BE-->>User: 302 Found → accounts.google.com/o/oauth2/v2/auth (prompt=select_account)<br/>Set-Cookie: oauth_state (HttpOnly, SameSite=Lax, Path=/api/v1/auth/oauth)

  User->>Google: Chọn tài khoản Google & chấp thuận (openid email profile)
  Google-->>User: 302 Found → /api/v1/auth/oauth/google/callback?code=...&state=...&scope=...

  User->>BE: GET /api/v1/auth/oauth/google/callback (gửi kèm Cookie oauth_state)
  BE->>BE: Xóa ngay Cookie oauth_state<br/>Verify chữ ký JWT & timingSafeEqual(state)
  BE->>Google: POST oauth2.googleapis.com/token (code + client_secret + code_verifier)
  Google-->>BE: access_token
  BE->>Google: GET openidconnect.googleapis.com/v1/userinfo
  Google-->>BE: { sub, email, email_verified, name, picture }

  BE->>DB: Transaction: Kiểm tra email_verified === true<br/>Phân giải User / tạo User mới → lưu hash One-Time Exchange Code (60s)
  BE-->>User: 302 Found → OAUTH_FRONTEND_CALLBACK_URL?intent=login&provider=google&code=oneTimeCode

  User->>BE: POST /api/v1/auth/oauth/exchange { code }<br/>(Headers: X-Requested-With, Accept-Language; withCredentials: true)
  BE->>DB: Transaction (pessimistic_write): Xác thực & đánh dấu consumedAt<br/>issueTokenPair(user) → lưu refresh_tokens
  BE-->>User: 200 OK { accessToken, user }<br/>Set-Cookie: refresh_token (HttpOnly, Path=/api/v1/auth)
```

### 2.2 Luồng Liên kết tài khoản Google từ `/account` (`intent = 'link'`)

```mermaid
sequenceDiagram
  autonumber
  actor User as FE (/account — Đã đăng nhập)
  participant BE as nest-base (OAuthController/Service)
  participant DB as PostgreSQL
  participant Google as Google OAuth / OIDC

  User->>BE: POST /api/v1/auth/oauth/google/link<br/>(Authorization: Bearer accessToken, withCredentials: true)
  BE->>DB: Kiểm tra user chưa liên kết Google
  BE->>BE: Sinh state + PKCE, ký oauth_state (intent: 'link', provider: 'google', userId, 10m)
  BE-->>User: 200 OK { authorizationUrl }<br/>Set-Cookie: oauth_state (HttpOnly, SameSite=Lax, Path=/api/v1/auth/oauth)

  User->>Google: window.location.assign(authorizationUrl)
  Google-->>User: 302 Found → /api/v1/auth/oauth/google/callback?code=...&state=...

  User->>BE: GET /api/v1/auth/oauth/google/callback (kèm Cookie oauth_state)
  BE->>BE: Xóa Cookie oauth_state, verify state & đổi code lấy Google userinfo
  BE->>DB: Transaction: Kiểm tra user.isActive & Google sub chưa thuộc user khác<br/>Tạo bản ghi oauth_accounts (userId, 'google', sub, email)
  BE-->>User: 302 Found → OAUTH_FRONTEND_CALLBACK_URL?intent=link&provider=google&status=linked
```

---

## 3. Thiết kế Cơ sở dữ liệu (Hạ tầng OAuth dùng chung)

### 3.1 Sơ đồ thực thể (ERD)

```mermaid
erDiagram
  users ||--o{ oauth_accounts : "has"
  users ||--o{ oauth_exchange_codes : "has"
  users ||--o{ refresh_tokens : "has"

  users {
    uuid id PK
    varchar email UK
    varchar name
    varchar password "nullable (null nếu OAuth-only)"
    boolean hasPassword "GENERATED ALWAYS AS (password IS NOT NULL) STORED"
    timestamptz emailVerifiedAt "nullable"
    boolean isActive
    int tokenVersion
    timestamptz createdAt
    timestamptz updatedAt
  }

  oauth_accounts {
    uuid id PK
    uuid userId FK
    enum provider "google | github"
    varchar providerAccountId "Google sub"
    varchar providerEmail "nullable"
    timestamptz createdAt
    timestamptz updatedAt
  }

  oauth_exchange_codes {
    uuid id PK
    uuid userId FK
    enum provider "google | github"
    varchar codeHash UK "SHA-256 (64 chars)"
    timestamptz expiresAt "INDEX (TTL 60s)"
    timestamptz consumedAt "nullable"
    timestamptz createdAt
  }
```

### 3.2 Chi tiết lược đồ
1. **Bảng `users` (cập nhật):**
   - `password`: đổi sang `nullable: true` (`varchar(60) NULL`, giữ `select: false`).
   - `hasPassword`: cột **`boolean GENERATED ALWAYS AS ("password" IS NOT NULL) STORED NOT NULL`** (`insert: false, update: false` trên TypeORM entity). PostgreSQL tự tính toán mỗi khi thay đổi `password`, giữ nguyên cô lập `select: false` trên bcrypt hash mà không bao giờ lệch trạng thái.
   - `emailVerifiedAt`: `timestamptz NULL` — ghi nhận thời điểm email đã được xác minh (gán `new Date()` khi tạo tài khoản từ Google với `email_verified === true`), dùng để chống OWASP Pre-Account Takeover.
2. **Bảng `oauth_accounts` (mới):**
   - Enum PostgreSQL `oauth_accounts_provider_enum` khai báo sẵn `'google'` và `'github'` để không cần `ALTER TYPE` khi bổ sung GitHub ở bước tiếp theo.
   - `providerAccountId`: lưu trường `sub` bất biến từ Google OIDC (`varchar(255)`).
   - `providerEmail`: lưu email Google để hiển thị trên thẻ "Tài khoản liên kết" (`varchar(255) NULL`).
   - **2 Unique Constraints:**
     - `UQ_oauth_accounts_provider_account (provider, providerAccountId)`: 1 tài khoản Google chỉ liên kết với duy nhất 1 người dùng.
     - `UQ_oauth_accounts_user_provider (userId, provider)`: 1 người dùng chỉ liên kết tối đa 1 tài khoản Google.
   - Foreign Key `userId → users(id) ON DELETE CASCADE`, `@Index()` trên `userId`.
3. **Bảng `oauth_exchange_codes` (mới):**
   - `codeHash`: SHA-256 (`varchar(64) UNIQUE`), `expiresAt` (`@Index()`, TTL 60 giây), `consumedAt` (`timestamptz NULL`), FK `userId → users(id) ON DELETE CASCADE`.

---

## 4. Đặc thù giao thức Google OIDC & Chính sách Bảo mật

### 4.1 Chi tiết kết nối Google OAuth 2.0 / OIDC
- **Authorize URL:** `https://accounts.google.com/o/oauth2/v2/auth`
  - Tham số: `client_id`, `redirect_uri`, `response_type=code`, `scope=openid email profile`, `state`, `code_challenge`, `code_challenge_method=S256`, `prompt=select_account` (cho phép user chủ động chọn đúng tài khoản Google khi đăng nhập nhiều tài khoản trên trình duyệt).
- **Token Exchange URL:** `POST https://oauth2.googleapis.com/token` (`Content-Type: application/x-www-form-urlencoded`)
  - Body: `client_id`, `client_secret`, `code`, `code_verifier`, `grant_type=authorization_code`, `redirect_uri`.
- **UserInfo URL:** `GET https://openidconnect.googleapis.com/v1/userinfo` (`Authorization: Bearer <access_token>`)
  - Parse qua Zod v4: `sub` (non-empty string), `email` (optional string), `email_verified` (boolean), `name` (optional string), `picture` (optional string).
  - Chuẩn hóa: `providerAccountId = data.sub`, `email = data.email?.trim().toLowerCase() ?? null`, `emailVerified = data.email_verified === true`, `name = data.name?.trim() || emailLocalPart` (cắt tối đa `NAME_MAX_LENGTH = 100`).
- **Lưu ý đặc thù `ValidationPipe` với Google Callback:**
  - Google luôn đính thêm các query params mở rộng như `scope`, `authuser`, `prompt`, `hd` vào callback URL.
  - Vì `nest-base` bật `ValidationPipe({ forbidNonWhitelisted: true })`, route callback **bắt buộc đọc tường minh từng tham số `@Query('code')`, `@Query('state')`, `@Query('error')`** thay vì dùng DTO bị chặn bởi `forbidNonWhitelisted`.

### 4.2 Phân giải tài khoản (`intent = 'login'`) — Chống OWASP Pre-Account Takeover
1. **Tìm theo `('google', sub)` trong `oauth_accounts`:**
   - Có bản ghi → kiểm tra `user.isActive` (khóa → `user_deactivated`), cập nhật `providerEmail` nếu đổi → cấp One-Time Exchange Code.
2. **Chưa có bản ghi → kiểm tra `email && emailVerified === true`:**
   - Nếu không thỏa → từ chối với `oauth_email_not_verified`.
3. **Tìm `users` theo `email` đã chuẩn hóa:**
   - **Đã tồn tại `user`:**
     - Nếu `!user.isActive` → `user_deactivated`.
     - Nếu `user.emailVerifiedAt === null` (tài khoản tạo thủ công qua `POST /auth/register` chưa xác minh email): **CẤM tự động gộp** → trả lỗi `oauth_email_already_registered` (hướng dẫn đăng nhập bằng mật khẩu rồi liên kết Google trong `/account`).
     - Nếu `user.emailVerifiedAt !== null` (tài khoản đã xác minh email, ví dụ đã tạo trước bằng GitHub cùng email đã xác minh): tạo mới bản ghi `oauth_accounts` cho Google gắn vào `user` này và cấp One-Time Exchange Code.
   - **Chưa tồn tại `user`:**
     - Tạo mới `User` (`password: null`, `emailVerifiedAt: new Date()`, `isActive: true`, `tokenVersion: 0`, `roles: [defaultUserRole]`) + `OAuthAccount`, rồi cấp One-Time Exchange Code.

### 4.3 Liên kết (`link`), Hủy liên kết (`unlink`) & Cookie `oauth_state`
- **Khi `link`:** Email Google không bắt buộc trùng `user.email`; kiểm tra `user.isActive`, Google `sub` chưa thuộc user khác (`409 oauth_account_already_linked`), và user chưa liên kết tài khoản Google khác (`409 oauth_provider_already_linked`). Nếu `providerEmail === user.email && emailVerified && user.emailVerifiedAt === null`, cập nhật `user.emailVerifiedAt = new Date()`.
- **Khi `unlink` (`DELETE /api/v1/auth/oauth/google`):** Khóa `pessimistic_write` trên `User` trong transaction; chỉ cho phép gỡ nếu `user.hasPassword === true` hoặc tổng số `oauth_accounts >= 2`. Nếu không → `400 oauth_cannot_unlink_last_method`.
- **Cookie `oauth_state`:** `HttpOnly`, `Path=/api/v1/auth/oauth`, `Max-Age=600`, `Secure` theo env; nếu `AUTH_COOKIE_SAME_SITE === 'strict'` bắt buộc tự hạ xuống **`'lax'`** (vì `Strict` sẽ chặn trình duyệt gửi cookie trên cross-site top-level GET redirect từ Google về callback). Luôn xóa cookie ngay tại đầu callback.
- **Chống Open Redirect:** Chỉ redirect về `OAUTH_FRONTEND_CALLBACK_URL` cấu hình cố định trong `.env`.
- **Xử lý lỗi route redirect chuẩn Rule 3:** Gắn `@RawResponse()` + `@UseFilters(OAuthCallbackExceptionFilter)` để toàn bộ service chỉ `throw ServerException` (không nuốt lỗi) nhưng trình duyệt luôn được redirect sạch về FE với `errorCode`.

---

## 5. Biến môi trường Google & OAuth chung (`env.validation.ts` & `.env.example`)

| Biến môi trường | Bắt buộc | Mặc định | Mô tả & Ràng buộc |
| :--- | :---: | :---: | :--- |
| `OAUTH_STATE_SECRET` | Khi bật ≥ 1 provider | — | Chuỗi ngẫu nhiên tối thiểu `32` ký tự dùng ký `oauth_state` JWT; **khác** `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET` |
| `OAUTH_FRONTEND_CALLBACK_URL` | Khi bật ≥ 1 provider | — | URL trang callback FE (vd: `http://localhost:5173/auth/oauth/callback`), URL `http`/`https` hợp lệ; ở `production`, origin phải thuộc `CORS_ORIGINS` |
| `OAUTH_STATE_COOKIE_NAME` | Không | `oauth_state` | Tên `HttpOnly Cookie` lưu state tạm thời |
| `GOOGLE_CLIENT_ID` | Nhóm Google | — | OAuth 2.0 Client ID từ Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Nhóm Google | — | OAuth 2.0 Client Secret từ Google Cloud Console |
| `GOOGLE_CALLBACK_URL` | Nhóm Google | — | Redirect URI đăng ký trên Google Console (local qua Vite proxy: `http://localhost:5173/api/v1/auth/oauth/google/callback`) |

> **Quy tắc All-or-Nothing:** Nhóm `GOOGLE_*` phải khai báo đủ cả 3 hoặc cùng để trống. Khi không bật provider nào, server vẫn khởi động bình thường và các route Google trả `503 oauth_provider_not_configured`.

---

## 6. Danh sách đầu mục API (`/api/v1/auth`)

| Nhóm | Method | Endpoint | Xác thực | Rate Limit | HTTP thành công | Mô tả |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| Cấu hình | `GET` | `/api/v1/auth/oauth/providers` | Public | 100 req / phút | `200 OK` | Trả danh sách provider đang bật (`{ providers: ['google', ...] }`) |
| Đăng nhập | `GET` | `/api/v1/auth/oauth/google` | Public | 20 req / phút | `302 Found` | Đặt cookie `oauth_state` (`intent: 'login'`) + PKCE `S256` và redirect sang Google |
| Callback | `GET` | `/api/v1/auth/oauth/google/callback` | State Cookie | 20 req / phút | `302 Found` | Xác thực `state`, đổi `code` lấy Google userinfo, xử lý `login` / `link` và redirect về FE |
| Đổi phiên | `POST` | `/api/v1/auth/oauth/exchange` | Public + CSRF | 20 req / phút | `200 OK` | Đổi One-Time Exchange Code (60s) lấy `{ accessToken, user }` + `HttpOnly Cookie` `refresh_token` |
| Liên kết | `GET` | `/api/v1/auth/oauth/accounts` | Bearer JWT | 100 req / phút | `200 OK` | Lấy danh sách tài khoản OAuth đang liên kết (`ConnectedOAuthAccountResponseDto[]`) |
| Liên kết | `POST` | `/api/v1/auth/oauth/google/link` | Bearer JWT | 10 req / phút | `200 OK` | Đặt cookie `oauth_state` (`intent: 'link'`, `userId`) và trả `{ authorizationUrl }` |
| Liên kết | `DELETE` | `/api/v1/auth/oauth/google` | Bearer JWT | 10 req / phút | `204 No Content` | Hủy liên kết Google (chặn gỡ nếu là phương thức đăng nhập cuối cùng) |
| Mật khẩu | `POST` | `/api/v1/auth/set-password` | Bearer JWT | 5 req / phút | `200 OK` | Thiết lập mật khẩu lần đầu cho tài khoản OAuth-only (`hasPassword: false → true`), trả `UserResponseDto` |

> **Cập nhật trên API sẵn có:**
> - `UserResponseDto`: bổ sung `hasPassword: boolean`.
> - `POST /api/v1/auth/login`: chạy `verifyPassword(..., DUMMY_BCRYPT_HASH)` khi `user.password === null` và trả `401 invalid_credentials` (chống timing attack & email enumeration).
> - `PATCH /api/v1/auth/change-password`: trả `400 password_not_set` khi `user.password === null`.
> - Khai báo route tĩnh (`providers`, `accounts`, `exchange`) **trước** route động (`:provider`) trong `OAuthController` và áp dụng `noStoreCacheMiddleware` cho cả `AuthController` và `OAuthController`.

---

## 7. Bảng tổng hợp Mã lỗi & Từ điển i18n (`en` / `vi`)

| HTTP | `errorCode` (`ServerExceptionType`) | `messageKey` | Tiếng Anh (`en`) | Tiếng Việt (`vi`) |
| :---: | :--- | :--- | :--- | :--- |
| `400` | `password_not_set` | `error.passwordNotSet` | Your account does not have a password yet. Please set a password first | Tài khoản của bạn chưa có mật khẩu. Vui lòng thiết lập mật khẩu trước |
| `400` | `password_already_set` | `error.passwordAlreadySet` | Password is already set for this account. Please use change password instead | Tài khoản đã có mật khẩu. Vui lòng sử dụng chức năng đổi mật khẩu |
| `400` | `oauth_unsupported_provider` | `error.oauthUnsupportedProvider` | Unsupported OAuth provider | Nhà cung cấp đăng nhập không được hỗ trợ |
| `400` | `oauth_access_denied` | `error.oauthAccessDenied` | Sign-in was canceled or permission was denied | Bạn đã hủy đăng nhập hoặc từ chối cấp quyền |
| `400` | `oauth_invalid_state` | `error.oauthInvalidState` | OAuth session is invalid or has expired. Please try again | Phiên xác thực đã hết hạn hoặc không hợp lệ. Vui lòng thử lại |
| `400` | `oauth_email_not_verified` | `error.oauthEmailNotVerified` | Your account email is not verified by the provider | Email tài khoản chưa được nhà cung cấp xác minh |
| `400` | `oauth_cannot_unlink_last_method` | `error.oauthCannotUnlinkLastMethod` | Cannot unlink your only sign-in method. Please set a password or link another account first | Không thể hủy liên kết phương thức đăng nhập duy nhất. Vui lòng thiết lập mật khẩu hoặc liên kết tài khoản khác trước |
| `401` | `invalid_oauth_exchange_code` | `error.invalidOAuthExchangeCode` | OAuth sign-in code is invalid or has expired. Please try again | Mã xác thực đăng nhập không hợp lệ hoặc đã hết hạn. Vui lòng thử lại |
| `404` | `oauth_account_not_linked` | `error.oauthAccountNotLinked` | This provider is not linked to your account | Tài khoản của bạn chưa liên kết với nhà cung cấp này |
| `409` | `oauth_email_already_registered` | `error.oauthEmailAlreadyRegistered` | This email is already registered with a password. Sign in with your password, then link this account in Account Settings | Email này đã được đăng ký bằng mật khẩu. Vui lòng đăng nhập bằng mật khẩu rồi liên kết tài khoản này trong phần Cài đặt tài khoản |
| `409` | `oauth_account_already_linked` | `error.oauthAccountAlreadyLinked` | This external account is already linked to another user | Tài khoản này đã được liên kết với một người dùng khác |
| `409` | `oauth_provider_already_linked` | `error.oauthProviderAlreadyLinked` | This provider is already linked to your account | Tài khoản của bạn đã liên kết nhà cung cấp này trước đó |
| `502` | `oauth_provider_error` | `error.oauthProviderError` | Unable to complete authentication with the external provider. Please try again | Không thể hoàn tất xác thực với nhà cung cấp bên ngoài. Vui lòng thử lại |
| `503` | `oauth_provider_not_configured` | `error.oauthProviderNotConfigured` | This sign-in provider is not configured on the server | Phương thức đăng nhập này chưa được cấu hình trên máy chủ |

---

## 8. Cấu trúc thư mục & Định vị file (`AGENTS.md` Rule 5)

```text
src/
├── common/
│   ├── constant/
│   │   ├── oauth.constant.ts                    # [NEW] Hằng số OAuth dùng chung + Google OIDC URLs/scopes
│   │   ├── error-response.constant.ts           # [MOD] 14 mã lỗi OAuth & password
│   │   ├── response.constant.ts                 # [MOD] AUTH_SET_PASSWORD_SUCCESS, OAUTH_LINK_INIT_SUCCESS
│   │   ├── security.constant.ts                 # [MOD] Rate limit OAuth & cron dọn oauth_exchange_codes
│   │   └── validation-message.constant.ts       # [MOD] Validation keys cho ExchangeOAuthCodeDto
│   ├── dto/user-response.dto.ts                 # [MOD] Bổ sung hasPassword: boolean
│   ├── entity/
│   │   ├── user.entity.ts                       # [MOD] password nullable, hasPassword generated, emailVerifiedAt
│   │   ├── oauth-account.entity.ts              # [NEW] Bảng oauth_accounts
│   │   └── oauth-exchange-code.entity.ts        # [NEW] Bảng oauth_exchange_codes
│   ├── enum/
│   │   ├── oauth-provider.enum.ts               # [NEW] OAuthProvider { GOOGLE = 'google', GITHUB = 'github' }
│   │   ├── oauth-intent.enum.ts                 # [NEW] OAuthIntent { LOGIN = 'login', LINK = 'link' }
│   │   └── server-exception-type.enum.ts        # [MOD] 14 mã lỗi OAuth & password
│   ├── filter/oauth-callback-exception.filter.ts # [NEW] Redirect lỗi 302 về OAUTH_FRONTEND_CALLBACK_URL
│   ├── i18n/{en,vi}.translation.ts              # [MOD] Từ điển song ngữ đầy đủ
│   ├── interface/
│   │   ├── oauth-provider-client.interface.ts   # [NEW] Hợp đồng chung OAuthProviderClient (Google/GitHub đều implement)
│   │   ├── oauth-provider-config.interface.ts   # [NEW] OAuthProviderCredentials, OAuthStateCookieConfig
│   │   ├── oauth-state-payload.interface.ts     # [NEW] OAuthStatePayload
│   │   └── oauth-user-profile.interface.ts      # [NEW] OAuthUserProfile chuẩn hóa
│   ├── pipe/parse-oauth-provider.pipe.ts        # [NEW] Validate :provider → OAuthProvider
│   └── util/
│       ├── map-user-to-response.util.ts         # [MOD] Ánh xạ hasPassword
│       ├── oauth-pkce.util.ts                   # [NEW] State, PKCE S256 & timingSafeEqual
│       ├── oauth-state-cookie.util.ts           # [NEW] Đặt/đọc/xóa oauth_state cookie (SameSite=Lax safe)
│       └── oauth-redirect-url.util.ts           # [NEW] Dựng URL redirect về OAUTH_FRONTEND_CALLBACK_URL
├── config/env.validation.ts                     # [MOD] Validate OAUTH_* và nhóm GOOGLE_*
├── database/migrations/<ts>-add-oauth-tables.ts # [NEW] Migration DB
└── modules/
    ├── auth/
    │   ├── dto/                                 # [NEW] exchange-oauth-code, oauth-providers, connected-oauth-account, oauth-link-init, set-password
    │   ├── google-oauth.client.ts               # [NEW] Triển khai OAuthProviderClient cho Google OIDC (Zod v4)
    │   ├── oauth-provider.service.ts            # [NEW] Registry quản lý các OAuthProviderClient đang bật
    │   ├── oauth.service.ts                     # [NEW] Điều phối state, callback, account resolution, exchange, link/unlink, cron
    │   ├── oauth.controller.ts                  # [NEW] Endpoints /api/v1/auth/oauth/*
    │   ├── auth.controller.ts                   # [MOD] Thêm POST /auth/set-password
    │   ├── auth.service.ts                      # [MOD] issueSessionForUser, setPassword, hardening login/changePassword
    │   └── auth.module.ts                       # [MOD] Đăng ký OAuth entities, controller, services & GoogleOAuthClient
    └── user/user.service.ts                     # [MOD] createOAuthUser & setInitialPassword
```

---

## 9. Tài liệu liên quan

- [AGENTS.md](../../../AGENTS.md) — 5 nguyên tắc coding bắt buộc của `nest-base`
- [Tổng quan Module Auth nền tảng](../overview.md) · [Tiến độ Auth nền tảng](../README.md)
- [Theo dõi tiến độ Google OAuth](./README.md)
- [Phase 1 — Cơ sở dữ liệu, Migration & Biến môi trường Google](./phase-1.md)
- [Phase 2 — Hạ tầng OAuth dùng chung & Google OIDC Client](./phase-2.md)
- [Phase 3 — Luồng Đăng nhập / Đăng ký Google & One-Time Exchange](./phase-3.md)
- [Phase 4 — Quản lý Liên kết Google & Thiết lập mật khẩu OAuth-only](./phase-4.md)
- [Phase 5 — Google Cloud Console, Swagger, Hardening & Kiểm chứng E2E](./phase-5.md)
- [Tài liệu tích hợp GitHub OAuth 2.0 (BE)](../github/overview.md)
