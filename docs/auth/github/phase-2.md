# Phase 2 — Xây dựng `GitHubOAuthClient` (Node `fetch` + Zod v4 + `/user/emails`) & Đăng ký Provider

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ GitHub](./README.md) · [Tổng quan kiến trúc GitHub OAuth](./overview.md)

---

## 1. Mục tiêu

Xây dựng `GitHubOAuthClient` thuần TypeScript (implement `OAuthProviderClient`) sử dụng Node native `fetch` + `AbortSignal.timeout` + Zod v4 validation, xử lý trọn vẹn mọi đặc thù của GitHub API (header `Accept: application/json`, lỗi trong HTTP `200`, header `User-Agent`, đọc email riêng tư từ `/user/emails`), và đăng ký vào `OAuthProviderService` + `AuthModule`.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- Tuân thủ [AGENTS.md](../../../AGENTS.md):
  - **Cấm `any`:** Parse toàn bộ response JSON từ 3 endpoint GitHub (`/login/oauth/access_token`, `/user`, `/user/emails`) qua `unknown` + Zod v4 schemas.
  - **Mọi `try / catch` bắt buộc `throw`:** Mọi lỗi mạng, timeout, HTTP khác 2xx, JSON lỗi từ GitHub (`error` field) hoặc Zod parse fail đều ghi `logger.error` (không log `client_secret` hay `access_token`) và `throw ServerException.fromErrorResponse(ERROR_RESPONSE.OAUTH_PROVIDER_ERROR, { cause: error })`.
- Không cài thêm thư viện ngoài (`passport-github2`).

---

## 3. Checklist đầu việc chi tiết

### 3.1. Triển khai `src/modules/auth/github-oauth.client.ts`
- [x] **Định nghĩa Zod v4 schemas cho phản hồi GitHub**
  - *Công việc:*
    - `githubTokenResponseSchema`: hỗ trợ phân nhánh rõ giữa response thành công (`{ access_token: z.string().min(1) }`) và response lỗi GitHub trả trong HTTP `200` (`{ error: z.string().min(1), error_description: z.string().optional() }`).
    - `githubUserSchema`: `{ id: z.number().int().positive(), login: z.string().min(1), name: z.string().nullable().optional(), email: z.string().nullable().optional(), avatar_url: z.string().nullable().optional() }`.
    - `githubUserEmailSchema` & `githubUserEmailsSchema`: mảng `{ email: z.string().min(1), primary: z.boolean(), verified: z.boolean() }`.
  - *Tác dụng:* Loại bỏ hoàn toàn rủi ro runtime khi GitHub thay đổi payload hoặc trả lỗi dưới mã HTTP `200`.

- [x] **Triển khai `isConfigured()` & `buildAuthorizationUrl({ state, codeChallenge })`**
  - *Công việc:*
    - `readonly provider = OAuthProvider.GITHUB`.
    - `isConfigured()` trả `true` khi đủ 3 biến `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`.
    - Dựng URL tới `GITHUB_AUTHORIZE_URL` kèm `client_id`, `redirect_uri`, `scope=read:user user:email`, `state`, `code_challenge`, `code_challenge_method=S256`.

- [x] **Triển khai `exchangeCodeForProfile({ code, codeVerifier })`**
  - *Công việc:*
    1. **Đổi authorization `code` lấy `access_token`:** `POST GITHUB_TOKEN_URL` với `Accept: application/json`, `Content-Type: application/x-www-form-urlencoded`, body `client_id`, `client_secret`, `code`, `redirect_uri`, `code_verifier`, `signal: AbortSignal.timeout(OAUTH_HTTP_TIMEOUT_MS)`. Nếu có `error` hoặc thiếu `access_token` → ném `ERROR_RESPONSE.OAUTH_PROVIDER_ERROR`.
    2. **Đọc thông tin hồ sơ & email song song (`Promise.all`):**
       - `GET GITHUB_USER_URL` và `GET GITHUB_USER_EMAILS_URL` với headers `Authorization: Bearer <access_token>`, `Accept: application/vnd.github+json`, `User-Agent: nest-base`, `signal: AbortSignal.timeout(OAUTH_HTTP_TIMEOUT_MS)`.
    3. **Thuật toán chọn email đã xác minh (`resolveVerifiedGitHubEmail`):**
       - Lọc các email có `verified === true`.
       - Ưu tiên 1: `primary === true`.
       - Ưu tiên 2: email đầu tiên không kết thúc bằng `@users.noreply.github.com`.
       - Ưu tiên 3: email verified đầu tiên còn lại.
       - Nếu có → `email = selected.email.trim().toLowerCase()`, `emailVerified = true`; nếu không → `email = null`, `emailVerified = false`.
    4. **Chuẩn hóa `OAuthUserProfile`:**
       - `provider: OAuthProvider.GITHUB`
       - `providerAccountId: String(user.id)` (bất biến, không dùng `login`)
       - `name: (user.name?.trim() || user.login).slice(0, NAME_MAX_LENGTH)`
       - `email`, `emailVerified`, `avatarUrl: user.avatar_url ?? null`.
  - *Tác dụng:* Hoạt động chính xác cả khi người dùng GitHub ẩn email công khai và đảm bảo định danh không bị hỏng khi đổi username GitHub.

### 3.2. Đăng ký vào `OAuthProviderService` & `AuthModule`
- [x] **Cập nhật `src/modules/auth/oauth-provider.service.ts`**
  - *Công việc:* Inject `GitHubOAuthClient` vào constructor cùng `GoogleOAuthClient` và đưa vào map/registry các `OAuthProviderClient`.
- [x] **Cập nhật `src/modules/auth/auth.module.ts`**
  - *Công việc:* Đăng ký `GitHubOAuthClient` trong mảng `providers` của `AuthModule`.
  - *Tác dụng:* Toàn bộ endpoints `/api/v1/auth/oauth/github*` và `GET /api/v1/auth/oauth/providers` tự động hỗ trợ GitHub mà không cần sửa `OAuthController` hay `OAuthService`.

---

## 4. Danh sách file dự kiến tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/modules/auth/github-oauth.client.ts` | Triển khai `OAuthProviderClient` cho GitHub OAuth 2.0 (Zod v4 + `/user/emails`) |
| Sửa | `src/modules/auth/oauth-provider.service.ts` | Đăng ký `GitHubOAuthClient` vào registry providers |
| Sửa | `src/modules/auth/auth.module.ts` | Thêm `GitHubOAuthClient` vào `providers` |

---

## 5. Tiêu chí hoàn thành Phase 2

- [x] `GET /api/v1/auth/oauth/providers` tự động trả về `'github'` khi cấu hình đủ `GITHUB_*`, và không trả về `'github'` khi để trống `GITHUB_*`.
- [x] `GitHubOAuthClient` xử lý chuẩn trường hợp `GET /user` trả `email: null` nhờ đọc `/user/emails`, và bắt được lỗi GitHub trả trong HTTP `200`.
- [x] Không có bất kỳ `any` hay `try/catch` nuốt lỗi nào.
- [x] `yarn lint` (`0 warnings, 0 errors`, 147 files) và `yarn build` pass sạch.
