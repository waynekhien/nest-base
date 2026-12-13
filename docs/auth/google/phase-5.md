# Phase 5 — Cấu hình Google Cloud Console, Swagger, Hardening & Kiểm chứng E2E

- **Trạng thái:** `[ ]` Chưa thực hiện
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
- [ ] **Hoàn thiện Swagger decorators** trên `OAuthController` và `POST /auth/set-password` (`@ApiOperation`, `@ApiParam`, `@ApiSuccessResponse`, `@ApiNoContentResponse`, `@ApiBearerAuth`, `@ApiHeader(CSRF_HEADER_SWAGGER_NAME)` và các mã lỗi `4xx`/`5xx`).
- [ ] **Cập nhật `nest-base/README.md`** bổ sung biến môi trường Google OAuth & tóm tắt luồng OAuth.

### 3.2. Rà soát Bảo mật & `AGENTS.md`
- [ ] Kiểm tra PKCE `S256`, `state` (32B) so khớp `timingSafeEqual`, `oauth_state` cookie (`HttpOnly`, `SameSite=Lax`, tự xóa tại callback).
- [ ] Kiểm tra không lộ token trên URL, one-time exchange code lưu SHA-256 (TTL 60s, `pessimistic_write`), chống Open Redirect, chống OWASP Pre-Account Takeover, không lưu Google token vào DB, và `Cache-Control: no-store` trên mọi route `/api/v1/auth/*` & `/api/v1/auth/oauth/*`.
- [ ] Kiểm tra 0 `any`, không nuốt lỗi trong `try/catch`, đúng vị trí thư mục Rule 5, không tạo file test mới.
- [ ] Chạy `yarn lint` (`0 warnings, 0 errors`) và `yarn build` sạch.

### 3.3. Kiểm chứng End-to-End Google (BE ↔ FE)
- [ ] **Đăng ký mới bằng Google:** Email chưa tồn tại → tạo user (`hasPassword: false`, `emailVerifiedAt != null`, role `user`), cấp session (`accessToken` + `HttpOnly Cookie`), `F5` giữ phiên.
- [ ] **Đăng nhập lại bằng Google:** Đăng nhập thẳng vào user hiện hữu.
- [ ] **Chống Pre-Account Takeover:** Tài khoản local tạo bằng `POST /auth/register` (`emailVerifiedAt = null`) → thử đăng nhập Google cùng email → BE redirect `errorCode=oauth_email_already_registered`.
- [ ] **Hủy trên màn hình consent Google:** Redirect `errorCode=oauth_access_denied`.
- [ ] **Liên kết & Hủy liên kết Google trên `/account`:**
  - User local liên kết Google thành công → `GET /auth/oauth/accounts` có Google → hủy liên kết thành công (`204`).
  - User Google-only (`hasPassword: false`) cố hủy liên kết Google → `400 oauth_cannot_unlink_last_method`.
  - User Google-only gọi `POST /auth/set-password` → `hasPassword: true` → hủy liên kết Google thành công và đăng nhập lại bằng mật khẩu mới.
- [ ] **Kịch bản biên:** Dùng lại exchange `code` lần 2 / sau 60s → `401 invalid_oauth_exchange_code`; thiếu `X-Requested-With` trên `/exchange` → `403 csrf_validation_failed`; tài khoản `isActive = false` → `user_deactivated`; đổi `Accept-Language: vi` ↔ `en` trả đúng ngôn ngữ.

---

## 4. Tiêu chí hoàn tất Google OAuth BE (Definition of Done)

- [ ] Toàn bộ 5 Phase trong [README.md](./README.md) đạt `[x]`.
- [ ] Tất cả kịch bản E2E Google hoạt động ổn định.
- [ ] `yarn lint` và `yarn build` thoát với mã `0`.
