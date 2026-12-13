# Tiến độ phát triển — `nest-base` (Đăng nhập & Liên kết bằng GitHub OAuth 2.0)

File tổng dùng để theo dõi tiến độ triển khai tính năng **Đăng nhập, Đăng ký, Liên kết và Hủy liên kết tài khoản bằng GitHub (OAuth 2.0)** cho module `Auth` trên Backend `nest-base`.

Quy ước trạng thái:
- `[x]` — Đã hoàn thành và kiểm chứng
- `[ ]` — Chưa thực hiện

> **Điều kiện tiên quyết:** Tái sử dụng 100% lớp nền tảng OAuth đa nhà cung cấp đã xây dựng trong [docs/auth/google/README.md](../google/README.md) (`oauth_accounts`, `oauth_exchange_codes`, `users.hasPassword` & `emailVerifiedAt`, `OAuthController`, `OAuthService`, `OAuthProviderService`, `OAuthCallbackExceptionFilter`, `POST /auth/set-password`).

Xem tài liệu kiến trúc tổng quan, sơ đồ luồng, đặc thù GitHub API và hợp đồng endpoint tại [overview.md](./overview.md).

Liên kết liên quan:
- Tiến độ nền tảng Auth cốt lõi: [docs/auth/README.md](../README.md)
- Tài liệu Google OAuth 2.0 & nền tảng OAuth chung: [docs/auth/google/README.md](../google/README.md)

---

## Tổng quan các Phase

- [x] [Phase 1 — Biến môi trường GitHub (`GITHUB_*`) & Kiểm tra hạ tầng OAuth dùng chung](./phase-1.md)
- [x] [Phase 2 — Xây dựng `GitHubOAuthClient` (Node `fetch` + Zod v4 + `/user/emails`) & Đăng ký Provider](./phase-2.md)
- [x] [Phase 3 — Tích hợp Luồng Đăng nhập, Liên kết, Hủy liên kết & Tương tác đa Provider (Google + GitHub)](./phase-3.md)
- [x] [Phase 4 — Cấu hình GitHub OAuth App, Swagger, Hardening & Kiểm chứng E2E](./phase-4.md) *(hoàn tất phần BE; còn kiểm thử trình duyệt cùng FE + GitHub OAuth App thật)*

---

## Chi tiết nhanh theo từng Phase

### Phase 1 — Biến môi trường GitHub & Kiểm tra hạ tầng OAuth ([chi tiết](./phase-1.md))
- [x] Mở rộng `src/config/env.validation.ts` và `.env.example` thêm nhóm all-or-nothing `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL` và cập nhật điều kiện bật `OAUTH_STATE_SECRET` / `OAUTH_FRONTEND_CALLBACK_URL` khi bật Google **hoặc** GitHub
- [x] Bổ sung hằng số giao thức GitHub vào `src/common/constant/oauth.constant.ts` (`GITHUB_AUTHORIZE_URL`, `GITHUB_TOKEN_URL`, `GITHUB_USER_URL`, `GITHUB_USER_EMAILS_URL`, scopes `read:user user:email`, headers `Accept` & `User-Agent`, suffix `@users.noreply.github.com`)
- [x] Xác minh hạ tầng OAuth dùng chung đã có đủ `OAuthProvider.GITHUB` trong enum & DB (`oauth_accounts_provider_enum`)

### Phase 2 — Xây dựng `GitHubOAuthClient` & Đăng ký Provider ([chi tiết](./phase-2.md))
- [x] Tạo `src/modules/auth/github-oauth.client.ts` implement `OAuthProviderClient` dùng Node native `fetch` + `AbortSignal.timeout` + Zod v4 validation (0 `any`, 0 dependency mới)
- [x] Xử lý đủ đặc thù GitHub: gắn `Accept: application/json` khi đổi token, kiểm tra lỗi trả về kể cả khi HTTP `200`, gắn `Accept: application/vnd.github+json` + `User-Agent: nest-base` khi gọi `/user` & `/user/emails`
- [x] Triển khai thuật toán chọn email đã xác minh từ `GET /user/emails` (ưu tiên `primary && verified` → `verified` không phải noreply → `verified` còn lại; fallback `name = profile.name?.trim() || profile.login`)
- [x] Đăng ký `GitHubOAuthClient` trong `AuthModule` và `OAuthProviderService` để `GET /api/v1/auth/oauth/providers` tự trả thêm `'github'`

### Phase 3 — Tích hợp Luồng Đăng nhập, Liên kết & Đa Provider ([chi tiết](./phase-3.md))
- [x] Xác minh trọn bộ route GitHub hoạt động qua `OAuthController` & `OAuthService`: `GET /auth/oauth/github`, `GET /auth/oauth/github/callback`, `POST /auth/oauth/exchange`, `POST /auth/oauth/github/link`, `DELETE /auth/oauth/github`
- [x] Kiểm chứng chính sách phân giải tài khoản: chặn Pre-Account Takeover khi trùng tài khoản local `emailVerifiedAt === null`, và tự động liên kết an toàn khi trùng email đã xác minh từ Google (`emailVerifiedAt !== null`)
- [x] Kiểm chứng cơ chế khóa `pessimistic_write` khi tài khoản vừa có Google vừa có GitHub (`hasPassword === false` vẫn được phép hủy 1 trong 2, chỉ chặn khi gỡ provider cuối cùng)

### Phase 4 — Cấu hình GitHub OAuth App, Swagger, Hardening & Kiểm chứng E2E ([chi tiết](./phase-4.md))
- [x] Cập nhật hướng dẫn tạo GitHub OAuth App (local qua Vite proxy & production — tách 2 app vì GitHub giới hạn 1 callback URL/app) và `nest-base/README.md`
- [x] Xác minh Swagger `/api/docs` hiển thị đầy đủ enum `github` và các response mẫu
- [x] Rà soát chất lượng mã nguồn (`yarn lint`, `yarn build`) và kiểm thử HTTP tự động BE; *(còn bước kiểm thử trình duyệt cùng GitHub OAuth App thật & FE sau khi xong FE)*
