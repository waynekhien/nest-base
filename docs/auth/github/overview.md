# Tài liệu Tổng quan — Đăng nhập & Liên kết GitHub OAuth 2.0 (BE)

Tài liệu đặc tả kiến trúc, đặc thù giao thức GitHub OAuth 2.0, xử lý email riêng tư (`/user/emails`), hợp đồng API và quy tắc bảo mật cho tính năng **Đăng nhập, Đăng ký, Liên kết và Hủy liên kết bằng GitHub** trong `nest-base` (NestJS 12, ESM `nodenext`, TypeScript 6, PostgreSQL + TypeORM).

---

## 1. Mục tiêu, Phạm vi & Quan hệ với Hạ tầng OAuth chung

### 1.1 Phần tái sử dụng 100% từ Hạ tầng OAuth chung ([docs/auth/google/overview.md](../google/overview.md))
Nhờ thiết kế đa nhà cung cấp ngay từ đầu, tính năng GitHub **không cần thêm bảng DB mới, không cần migration mới và không cần viết lại controller hay logic phát hành session**:
- **Cơ sở dữ liệu:** Bảng `users` (`password` nullable, `hasPassword` generated, `emailVerifiedAt`), `oauth_accounts` (enum đã chứa sẵn `'github'`, 2 unique constraints `(provider, providerAccountId)` & `(userId, provider)`), `oauth_exchange_codes` (SHA-256, TTL 60s).
- **Bảo mật & Phiên:** PKCE `S256`, signed `HttpOnly Cookie` `oauth_state` (`SameSite=Lax`), `OAuthCallbackExceptionFilter`, `CookieCsrfGuard`, `POST /api/v1/auth/oauth/exchange`, `POST /api/v1/auth/set-password`, cron dọn mã hết hạn, và bộ 14 mã lỗi + từ điển song ngữ `en`/`vi`.
- **Kiến trúc mở (`OAuthProviderClient`):** Chỉ cần tạo `GitHubOAuthClient` implement interface `OAuthProviderClient`, bổ sung biến môi trường `GITHUB_*` và đăng ký vào `OAuthProviderService`.

### 1.2 Tại sao tự xây `GitHubOAuthClient` bằng Node native `fetch` + Zod v4 thay vì `passport-github2`?
- **`passport-github2` đã ngừng bảo trì nhiều năm:** Đóng gói CommonJS cũ, `@types/passport-github2` yếu (dễ vi phạm luật cấm `any` của `AGENTS.md`), không hỗ trợ PKCE `S256`, và **không tự xử lý đầy đủ trường hợp người dùng bật ẩn email công khai** trên GitHub profile.
- **Native `fetch` + Zod v4 (zero dependency mới):** Kiểm soát đầy đủ header `Accept: application/json`, `User-Agent: nest-base`, bắt chính xác lỗi GitHub trả trong HTTP `200`, gọi `GET https://api.github.com/user/emails` để lọc email `primary && verified`, và gắn `AbortSignal.timeout(10_000)`.

### 1.3 Ngoài phạm vi (Non-Goals)
- **Không lưu GitHub Access Token vào DB** (*Data Minimization* — chỉ dùng trong giây lát tại bước callback để đọc profile/email rồi hủy bỏ, không truy cập repository hay API GitHub của người dùng sau khi đăng nhập).
- **Không đồng bộ `avatar_url` từ GitHub** (dành riêng cho module Ảnh đại diện về sau).

---

## 2. Sơ đồ luồng GitHub OAuth 2.0

### 2.1 Luồng Đăng nhập / Đăng ký GitHub (`intent = 'login'`)

```mermaid
sequenceDiagram
  autonumber
  actor User as Trình duyệt / FE (SPA)
  participant BE as nest-base (OAuthController/Service)
  participant DB as PostgreSQL
  participant GitHub as GitHub OAuth & REST API

  User->>BE: GET /api/v1/auth/oauth/github (Top-level navigation)
  BE->>BE: Sinh state (32B), PKCE codeVerifier + codeChallenge (S256)<br/>Ký JWT oauth_state (intent: 'login', provider: 'github', 10m)
  BE-->>User: 302 Found → github.com/login/oauth/authorize (scope: read:user user:email)<br/>Set-Cookie: oauth_state (HttpOnly, SameSite=Lax, Path=/api/v1/auth/oauth)

  User->>GitHub: Đăng nhập & cấp quyền đọc hồ sơ + email
  GitHub-->>User: 302 Found → /api/v1/auth/oauth/github/callback?code=...&state=...

  User->>BE: GET /api/v1/auth/oauth/github/callback (gửi kèm Cookie oauth_state)
  BE->>BE: Xóa ngay Cookie oauth_state<br/>Verify chữ ký JWT & timingSafeEqual(state)
  BE->>GitHub: POST github.com/login/oauth/access_token (Accept: application/json)
  GitHub-->>BE: { access_token, token_type, scope }
  BE->>GitHub: GET api.github.com/user + GET api.github.com/user/emails<br/>(Authorization: Bearer, Accept: vnd.github+json, User-Agent: nest-base)
  GitHub-->>BE: { id, login, name } & danh sách emails (primary, verified)

  BE->>DB: Transaction: Chọn verified email → phân giải User / tạo User mới<br/>Lưu hash One-Time Exchange Code (TTL 60s)
  BE-->>User: 302 Found → OAUTH_FRONTEND_CALLBACK_URL?intent=login&provider=github&code=oneTimeCode

  User->>BE: POST /api/v1/auth/oauth/exchange { code }<br/>(Headers: X-Requested-With, Accept-Language; withCredentials: true)
  BE->>DB: Transaction (pessimistic_write): Xác thực & đánh dấu consumedAt<br/>issueTokenPair(user) → lưu refresh_tokens
  BE-->>User: 200 OK { accessToken, user }<br/>Set-Cookie: refresh_token (HttpOnly, Path=/api/v1/auth)
```

### 2.2 Luồng Liên kết tài khoản GitHub từ `/account` (`intent = 'link'`)

```mermaid
sequenceDiagram
  autonumber
  actor User as FE (/account — Đã đăng nhập)
  participant BE as nest-base (OAuthController/Service)
  participant DB as PostgreSQL
  participant GitHub as GitHub OAuth & REST API

  User->>BE: POST /api/v1/auth/oauth/github/link<br/>(Authorization: Bearer accessToken, withCredentials: true)
  BE->>DB: Kiểm tra user chưa liên kết GitHub
  BE->>BE: Sinh state + PKCE, ký oauth_state (intent: 'link', provider: 'github', userId, 10m)
  BE-->>User: 200 OK { authorizationUrl }<br/>Set-Cookie: oauth_state (HttpOnly, SameSite=Lax, Path=/api/v1/auth/oauth)

  User->>GitHub: window.location.assign(authorizationUrl)
  GitHub-->>User: 302 Found → /api/v1/auth/oauth/github/callback?code=...&state=...

  User->>BE: GET /api/v1/auth/oauth/github/callback (kèm Cookie oauth_state)
  BE->>BE: Xóa Cookie oauth_state, verify state & gọi /user + /user/emails
  BE->>DB: Transaction: Kiểm tra user.isActive & GitHub id chưa thuộc user khác<br/>Tạo bản ghi oauth_accounts (userId, 'github', String(id), providerEmail)
  BE-->>User: 302 Found → OAUTH_FRONTEND_CALLBACK_URL?intent=link&provider=github&status=linked
```

---

## 3. Đặc thù kỹ thuật của GitHub OAuth 2.0 (Bắt buộc lưu ý)

1. **Header `Accept: application/json` tại Token Endpoint:**
   - Endpoint: `POST https://github.com/login/oauth/access_token` (`Content-Type: application/x-www-form-urlencoded`).
   - Nếu thiếu `Accept: application/json`, GitHub trả về chuỗi `access_token=...&scope=...` thay vì JSON.
   - **Bẫy lỗi HTTP `200`:** Khi `code` hết hạn hoặc sai (`bad_verification_code`, `incorrect_client_credentials`), GitHub vẫn có thể trả HTTP **`200 OK`** với body `{ "error": "bad_verification_code", "error_description": "..." }`. Phải parse bằng Zod v4 kiểm tra trường `error` trước khi đọc `access_token`.
2. **Header `User-Agent` bắt buộc trên GitHub REST API:**
   - Mọi request tới `https://api.github.com/user` và `https://api.github.com/user/emails` bắt buộc gắn `User-Agent: nest-base` và `Accept: application/vnd.github+json` (thiếu `User-Agent` sẽ bị GitHub trả `403 Forbidden`).
3. **Định danh bất biến (`providerAccountId`):**
   - GitHub cho phép người dùng đổi `login` (username), nên **tuyệt đối dùng `String(profile.id)`** (số nguyên dương bất biến từ `/user`) làm `providerAccountId`, không dùng `login`.
   - Tên hiển thị chuẩn hóa: `profile.name?.trim() || profile.login` (cắt tối đa `NAME_MAX_LENGTH = 100` ký tự).
4. **Xử lý Private Email qua `GET https://api.github.com/user/emails` (scope `read:user user:email`):**
   - Khi người dùng bật *"Keep my email addresses private"* trên GitHub, trường `email` trong `GET /user` sẽ trả về **`null`**.
   - `GitHubOAuthClient` luôn gọi song song `GET /user` và `GET /user/emails` rồi chọn email theo thứ tự ưu tiên:
     1. Email có `primary === true && verified === true`.
     2. Email đầu tiên có `verified === true` và **không** kết thúc bằng `@users.noreply.github.com`.
     3. Email đầu tiên có `verified === true` (kể cả địa chỉ noreply nếu người dùng chỉ có email đó được xác minh).
     4. Nếu danh sách không có bất kỳ email nào `verified === true` → `email = null, emailVerified = false` → luồng `login` từ chối với `oauth_email_not_verified` (luồng `link` vẫn hoạt động bình thường với `providerEmail = null` vì không phụ thuộc email để khớp tài khoản).
5. **Tương tác đa nhà cung cấp (Google + GitHub):**
   - Nếu user đã tạo tài khoản bằng Google (`emailVerifiedAt !== null`) rồi đăng nhập bằng GitHub dùng cùng email đã `verified` → tự động liên kết an toàn vào cùng 1 `User` (không tạo tài khoản trùng).
   - Nếu user đăng ký thủ công bằng `POST /auth/register` (`emailVerifiedAt === null`) rồi bấm đăng nhập GitHub cùng email → từ chối `oauth_email_already_registered` để chống OWASP Pre-Account Takeover.
   - Nếu user OAuth-only (`hasPassword === false`) đã liên kết **cả Google và GitHub** (`oauth_accounts.length === 2`), user được phép hủy liên kết 1 trong 2 provider mà vẫn giữ quyền truy cập; chỉ bị chặn `400 oauth_cannot_unlink_last_method` khi cố gỡ provider cuối cùng.

---

## 4. Biến môi trường GitHub (`env.validation.ts` & `.env.example`)

| Biến môi trường | Bắt buộc | Mặc định | Mô tả & Ràng buộc |
| :--- | :---: | :---: | :--- |
| `GITHUB_CLIENT_ID` | Nhóm GitHub | — | Client ID từ GitHub OAuth App |
| `GITHUB_CLIENT_SECRET` | Nhóm GitHub | — | Client Secret từ GitHub OAuth App |
| `GITHUB_CALLBACK_URL` | Nhóm GitHub | — | Authorization callback URL đăng ký trên GitHub (local qua Vite proxy: `http://localhost:5173/api/v1/auth/oauth/github/callback`) |

> **Ràng buộc All-or-Nothing:** Nhóm `GITHUB_*` phải khai báo đủ cả 3 hoặc cùng để trống. Khi bật GitHub (kể cả khi Google tắt), `OAUTH_STATE_SECRET` (≥ 32 ký tự, khác 2 JWT secrets) và `OAUTH_FRONTEND_CALLBACK_URL` là bắt buộc.

---

## 5. Đầu mục API cho GitHub (`/api/v1/auth/oauth`)

| Nhóm | Method | Endpoint | Xác thực | Rate Limit | HTTP thành công | Mô tả |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| Cấu hình | `GET` | `/api/v1/auth/oauth/providers` | Public | 100 req / phút | `200 OK` | Trả về `'github'` trong mảng `providers` khi nhóm `GITHUB_*` được cấu hình |
| Đăng nhập | `GET` | `/api/v1/auth/oauth/github` | Public | 20 req / phút | `302 Found` | Đặt cookie `oauth_state` (`intent: 'login'`) + PKCE `S256` và redirect sang GitHub |
| Callback | `GET` | `/api/v1/auth/oauth/github/callback` | State Cookie | 20 req / phút | `302 Found` | Đổi `code`, gọi `/user` & `/user/emails`, xử lý `login` / `link` và redirect về FE |
| Đổi phiên | `POST` | `/api/v1/auth/oauth/exchange` | Public + CSRF | 20 req / phút | `200 OK` | Dùng chung: đổi One-Time Exchange Code lấy `{ accessToken, user }` + `HttpOnly Cookie` `refresh_token` |
| Liên kết | `POST` | `/api/v1/auth/oauth/github/link` | Bearer JWT | 10 req / phút | `200 OK` | Đặt cookie `oauth_state` (`intent: 'link'`, `userId`) và trả `{ authorizationUrl }` |
| Liên kết | `DELETE` | `/api/v1/auth/oauth/github` | Bearer JWT | 10 req / phút | `204 No Content` | Hủy liên kết GitHub (chặn gỡ nếu là phương thức đăng nhập cuối cùng) |

> Toàn bộ 14 mã lỗi và từ điển song ngữ `en`/`vi` đã được chuẩn hóa dùng chung tại [docs/auth/google/overview.md — Mục 7](../google/overview.md#7-bảng-tổng-hợp-mã-lỗi--từ-điển-i18n-en--vi).

---

## 6. Cấu trúc file tác động (`AGENTS.md` Rule 5)

```text
src/
├── common/
│   └── constant/
│       └── oauth.constant.ts             # [MOD] Bổ sung GITHUB_* URLs, scopes, headers, noreply suffix
├── config/
│   └── env.validation.ts                 # [MOD] Bổ sung nhóm biến môi trường GITHUB_* (all-or-nothing)
└── modules/
    └── auth/
        ├── github-oauth.client.ts        # [NEW] Triển khai OAuthProviderClient cho GitHub OAuth 2.0 (Zod v4)
        ├── oauth-provider.service.ts     # [MOD] Đăng ký GitHubOAuthClient vào registry providers
        └── auth.module.ts                # [MOD] Thêm GitHubOAuthClient vào providers
```

---

## 7. Tài liệu liên quan

- [AGENTS.md](../../../AGENTS.md) — 5 nguyên tắc coding bắt buộc của `nest-base`
- [Tài liệu Google OAuth 2.0 & Hạ tầng OAuth chung (BE)](../google/overview.md)
- [Theo dõi tiến độ GitHub OAuth](./README.md)
- [Phase 1 — Biến môi trường GitHub & Kiểm tra hạ tầng OAuth](./phase-1.md)
- [Phase 2 — Xây dựng `GitHubOAuthClient` & Đăng ký Provider](./phase-2.md)
- [Phase 3 — Tích hợp Luồng Đăng nhập, Liên kết & Đa Provider](./phase-3.md)
- [Phase 4 — Cấu hình GitHub OAuth App, Swagger, Hardening & Kiểm chứng E2E](./phase-4.md)
