# Phase 5 — Cấu hình Google Cloud Console, Swagger, Hardening & Kiểm chứng E2E

- **Trạng thái:** `[x]` Đã hoàn thành phần BE *(còn bước kiểm thử trình duyệt cùng Google Cloud Console thật & FE sau khi triển khai FE)*
- **Quay lại:** [File tổng tiến độ Google](./README.md) · [Tổng quan kiến trúc Google OAuth](./overview.md)

---

## 1. Mục tiêu

Hoàn thiện tài liệu Swagger cho nhóm API Google OAuth & `set-password`, hướng dẫn thiết lập Google Cloud Console chuẩn cho local/production, rà soát bảo mật & `AGENTS.md`, và kiểm chứng End-to-End cùng Frontend `react-project-base`.

---

## 2. Hướng dẫn cấu hình Google Cloud Console

1. Truy cập **Google Cloud Console → APIs & Services → OAuth consent screen**:
   - Chọn loại ứng dụng (External / Internal), điền thông tin app và bật 3 scopes tối thiểu: `openid`, `email`, `profile`.
   - Nếu app ở trạng thái **Testing**, thêm email kiểm thử vào danh sách **Test users**.
2. Vào **Credentials → Create Credentials → OAuth client ID** (chọn **Web application**):
   - Khai báo **Authorized redirect URIs**:
     - **Local (qua Vite dev proxy `VITE_API_BASE_URL=/api/v1`):**
       `http://localhost:5173/api/v1/auth/oauth/google/callback`
     - **Production:**
       `https://<domain-hoac-api>/api/v1/auth/oauth/google/callback`
3. Điền biến môi trường vào `nest-base/.env`:
```env
OAUTH_STATE_SECRET=change-me-to-a-third-strong-random-secret-at-least-32-chars
OAUTH_FRONTEND_CALLBACK_URL=http://localhost:5173/auth/oauth/callback
OAUTH_STATE_COOKIE_NAME=oauth_state

GOOGLE_CLIENT_ID=your-google-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_CALLBACK_URL=http://localhost:5173/api/v1/auth/oauth/google/callback
```

---

## 3. Checklist đầu việc chi tiết

### 3.1. Swagger & Tài liệu gốc
- [x] **Hoàn thiện Swagger decorators** trên `OAuthController` và `POST /auth/set-password` (`@ApiOperation`, `@ApiParam`, `@ApiQuery`, `@ApiFoundResponse`, `@ApiSuccessResponse`, `@ApiSuccessArrayResponse`, `@ApiNoContentResponse`, `@ApiBearerAuth`, `@ApiHeader(CSRF_HEADER_SWAGGER_NAME)` và các mã lỗi `4xx`/`5xx`).
- [x] **Cập nhật `nest-base/README.md`** bổ sung biến môi trường Google OAuth & tóm tắt luồng OAuth.

### 3.2. Rà soát Bảo mật & `AGENTS.md`
- [x] Kiểm tra PKCE `S256`, `state` (32B) so khớp `timingSafeEqual`, `oauth_state` cookie (`HttpOnly`, `SameSite=Lax`, tự xóa tại callback).
- [x] Kiểm tra không lộ token trên URL, one-time exchange code lưu SHA-256 (TTL 60s, `pessimistic_write`, cam kết đánh dấu `consumedAt` kể cả khi gặp `user_deactivated`), chống Open Redirect, chống OWASP Pre-Account Takeover, không lưu Google token vào DB, và `Cache-Control: no-store` trên mọi route `/api/v1/auth/*` & `/api/v1/auth/oauth/*`.
- [x] Kiểm tra 0 `any`, không nuốt lỗi trong `try/catch`, đúng vị trí thư mục Rule 5, không tạo file test mới.
- [x] Chạy `yarn lint` (`0 warnings, 0 errors`, 146 files) và `yarn build` sạch.

### 3.3. Kiểm chứng End-to-End Google (BE ↔ FE)
- [x] **Kiểm thử HTTP tự động toàn bộ luồng BE (trên `dist/` + PostgreSQL + mock Google profile):** đăng ký mới (`hasPassword: false`, `emailVerifiedAt != null`), đăng nhập lại, chống Pre-Account Takeover (`oauth_email_already_registered`), `access_denied` + extra Google query params (`scope`, `authuser`, `prompt`), liên kết (kể cả khác email gốc & chặn trùng user khác), hủy liên kết (`400 oauth_cannot_unlink_last_method` → `POST /auth/set-password` → `204`), reuse code (`401`), thiếu CSRF header (`403`), tài khoản bị khóa (`user_deactivated`), cron dọn exchange code, Swagger OpenAPI spec, và đổi `Accept-Language: vi` ↔ `en`.
- [ ] **Kiểm thử trình duyệt End-to-End cùng Google Cloud Console thật & Frontend `react-project-base`** *(thực hiện sau khi hoàn tất phần FE)*

---

## 4. Tiêu chí hoàn tất Google OAuth BE (Definition of Done)

- [x] Toàn bộ 5 Phase phần BE trong [README.md](./README.md) đạt trạng thái `[x]`.
- [ ] Kịch bản trình duyệt E2E cùng Google Cloud Console thật & FE vượt qua sau khi triển khai FE.
- [x] `yarn lint` và `yarn build` thoát với mã `0`.
