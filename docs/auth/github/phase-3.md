# Phase 3 — Tích hợp Luồng Đăng nhập, Liên kết, Hủy liên kết & Tương tác đa Provider (Google + GitHub)

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ GitHub](./README.md) · [Tổng quan kiến trúc GitHub OAuth](./overview.md)

---

## 1. Mục tiêu

Xác minh toàn bộ luồng nghiệp vụ GitHub chạy thông suốt qua `OAuthController` và `OAuthService`, đặc biệt các tình huống đặc thù của GitHub và tương tác chéo giữa **GitHub**, **Google** và **tài khoản mật khẩu cục bộ**.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- Mọi luồng GitHub đều phải đi qua cùng chính sách bảo mật với Google:
  - `state` (32B) + PKCE `S256` + `oauth_state` cookie (`HttpOnly`, `SameSite=Lax`, xóa ngay ở callback).
  - One-Time Exchange Code (60s, SHA-256, `pessimistic_write`, `CookieCsrfGuard`).
  - `Cache-Control: no-store` trên mọi phản hồi `/api/v1/auth/oauth/*`.
- Giữ ranh giới sạch: không viết điều kiện đặc biệt theo từng provider trong `OAuthService` hay `OAuthController` (mọi khác biệt giao thức gói gọn trong `GitHubOAuthClient`).

---

## 3. Checklist đầu việc & Kịch bản kiểm chứng nghiệp vụ

### 3.1. Luồng Đăng nhập / Đăng ký GitHub (`intent = 'login'`)
- [x] **Đăng ký mới qua GitHub (kể cả khi ẩn email công khai):**
  - `GET /api/v1/auth/oauth/github` → `302` sang GitHub (`scope=read:user user:email`) kèm `Set-Cookie: oauth_state`.
  - Callback đọc được email đã `verified` từ `/user/emails` → tạo `User` mới (`password: null`, `hasPassword: false`, `emailVerifiedAt: now`, role `user`) và `OAuthAccount` (`provider: 'github'`, `providerAccountId: String(id)`).
  - `POST /api/v1/auth/oauth/exchange` trả `200 OK { accessToken, user }` + `HttpOnly Cookie` `refresh_token`.
- [x] **Đăng nhập lại bằng cùng tài khoản GitHub (kể cả sau khi user đổi username/email GitHub):**
  - Tra cứu theo `('github', String(id))` tìm đúng user cũ, cập nhật `providerEmail` nếu thay đổi và cấp phiên bình thường.
- [x] **Từ chối khi GitHub không có email đã xác minh (`emailVerified === false`):**
  - Redirect về FE với `errorCode=oauth_email_not_verified` và xóa cookie `oauth_state`.

### 3.2. Chính sách Phân giải Tài khoản & Tương tác chéo Google + GitHub
- [x] **Chống OWASP Pre-Account Takeover với tài khoản local chưa xác minh:**
  - User tạo bằng `POST /auth/register` (`emailVerifiedAt === null`) → đăng nhập GitHub cùng email → từ chối với `errorCode=oauth_email_already_registered`.
- [x] **Tự động gộp an toàn với tài khoản đã xác minh email (Google → GitHub hoặc ngược lại):**
  - User tạo trước bằng Google (`emailVerifiedAt !== null`) → đăng nhập GitHub bằng cùng email đã `verified` → tự động tạo bản ghi `OAuthAccount` thứ 2 (`github`) gắn vào đúng user hiện hữu (không tạo user trùng), `GET /auth/oauth/accounts` trả về cả `['github', 'google']`.

### 3.3. Liên kết (`link`) & Hủy liên kết (`unlink`) Đa Provider
- [x] **Liên kết GitHub vào tài khoản đã đăng nhập (kể cả khác email gốc):**
  - `POST /api/v1/auth/oauth/github/link` (Bearer JWT) trả `{ authorizationUrl }` + `Set-Cookie: oauth_state` (`intent: 'link'`).
  - Callback tạo bản ghi `oauth_accounts` ngay cả khi email GitHub khác `user.email` (hoặc `providerEmail === null`).
  - Nếu GitHub account đã liên kết với user khác → `errorCode=oauth_account_already_linked`.
  - Nếu user đã liên kết GitHub trước đó → `409 oauth_provider_already_linked`.
- [x] **Hủy liên kết GitHub & Chống tự khóa tài khoản (`DELETE /api/v1/auth/oauth/github`):**
  - User OAuth-only (`hasPassword: false`) chỉ có duy nhất GitHub → `400 oauth_cannot_unlink_last_method`.
  - User OAuth-only (`hasPassword: false`) có **cả Google và GitHub** → hủy liên kết GitHub thành công (`204`), sau đó cố hủy tiếp Google → bị chặn `400 oauth_cannot_unlink_last_method`.
  - User đã có mật khẩu (`hasPassword: true`, kể cả sau khi gọi `POST /auth/set-password`) → hủy liên kết GitHub thành công (`204`).
  - Gửi 2 request `DELETE /auth/oauth/google` và `DELETE /auth/oauth/github` **đồng thời** trên user `hasPassword: false` → nhờ khóa `pessimistic_write` trên `User`, tối đa 1 request thành công và request còn lại bị chặn `400 oauth_cannot_unlink_last_method`.

---

## 4. Tiêu chí hoàn thành Phase 3

- [x] Toàn bộ 5 endpoint GitHub (`GET /github`, `GET /github/callback`, `POST /exchange`, `POST /github/link`, `DELETE /github`) hoạt động nhất quán với Google.
- [x] Không phát sinh mã thừa hay logic điều kiện cứng theo provider trong `OAuthService` / `OAuthController`.
- [x] Các kịch bản tương tác chéo Google + GitHub và concurrency lock (`Promise.all` → `[204, 400 oauth_cannot_unlink_last_method]`) đều đạt kỳ vọng.
