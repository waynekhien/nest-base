# Phase 4 — Cấu hình GitHub OAuth App, Swagger, Hardening & Kiểm chứng E2E

- **Trạng thái:** `[x]` Đã hoàn thành phần BE *(còn bước kiểm thử trình duyệt cùng GitHub OAuth App thật & FE sau khi triển khai FE)*
- **Quay lại:** [File tổng tiến độ GitHub](./README.md) · [Tổng quan kiến trúc GitHub OAuth](./overview.md)

---

## 1. Mục tiêu

Chuẩn hóa hướng dẫn tạo và cấu hình GitHub OAuth App cho môi trường Local/Production, cập nhật Swagger & `README.md` gốc, rà soát bảo mật/chất lượng mã nguồn và hoàn tất kiểm chứng End-to-End GitHub giữa `nest-base` (BE) và `react-project-base` (FE).

---

## 2. Hướng dẫn cấu hình GitHub OAuth App

> **Lưu ý đặc thù của GitHub OAuth App:** Mỗi GitHub OAuth App chỉ cho phép khai báo **duy nhất 1** `Authorization callback URL`. Cần tạo **2 OAuth App riêng biệt** cho môi trường `local/dev` và `production`.

1. Truy cập **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App** (link trực tiếp: https://github.com/settings/applications/new).
2. Điền thông tin ứng dụng:
   - **Application name:** ví dụ `Nest Base (Local)` hoặc `Nest Base`.
   - **Homepage URL:** `http://localhost:5173` (local) hoặc URL production của Frontend.
   - **Authorization callback URL:**
     - **Local (test BE trực tiếp trên Swagger):** `http://localhost:3000/api/v1/auth/oauth/github/callback`
     - **Local (qua Vite dev proxy `VITE_API_BASE_URL=/api/v1`):** `http://localhost:5173/api/v1/auth/oauth/github/callback`
     - **Production:** `https://<domain-hoac-api>/api/v1/auth/oauth/github/callback`
3. Bấm **Generate a new client secret** để lấy Client Secret.
4. Điền vào `nest-base/.env`:
```env
OAUTH_STATE_SECRET=change-me-to-a-third-strong-random-secret-at-least-32-chars
OAUTH_FRONTEND_CALLBACK_URL=http://localhost:5173/auth/oauth/callback
OAUTH_STATE_COOKIE_NAME=oauth_state

GITHUB_CLIENT_ID=your-github-client-id
GITHUB_CLIENT_SECRET=your-github-client-secret
GITHUB_CALLBACK_URL=http://localhost:5173/api/v1/auth/oauth/github/callback
```

---

## 3. Checklist đầu việc chi tiết

### 3.1. Swagger & Tài liệu gốc
- [x] Xác minh `/api/docs` (OpenAPI spec) hiển thị đầy đủ giá trị `enum: ['google', 'github']` cho `:provider` trên cả 4 route tham số động và cập nhật ví dụ `OAuthProvidersResponseDto`.
- [x] Cập nhật `nest-base/README.md` bổ sung nhóm biến môi trường `GITHUB_*` và hướng dẫn thiết lập GitHub OAuth App.
- [x] Cập nhật trạng thái `[x]` trong [docs/auth/github/README.md](./README.md) và `phase-1.md` → `phase-4.md`.

### 3.2. Rà soát Bảo mật & `AGENTS.md`
- [x] Kiểm tra không log `GITHUB_CLIENT_SECRET`, authorization `code`, `codeVerifier` hay GitHub `access_token` ra console/logger.
- [x] Kiểm tra không lưu GitHub token vào DB; `providerAccountId` dùng `String(user.id)` thay vì `login`.
- [x] Kiểm tra 0 `any`, không nuốt lỗi trong `try/catch`, không tạo file test mới.
- [x] Chạy `yarn lint` (`0 warnings, 0 errors`, 147 files) và `yarn build` sạch.

### 3.3. Kiểm chứng End-to-End GitHub (BE ↔ FE)
- [x] **Kiểm thử HTTP tự động toàn bộ luồng BE (trên `dist/` + PostgreSQL):** đăng ký mới GitHub (kể cả private email qua `/user/emails`), đăng nhập lại bằng `String(user.id)` giữ nguyên hồ sơ `users`, từ chối email chưa xác minh (`oauth_email_not_verified`), chống Pre-Account Takeover (`oauth_email_already_registered`), tự động gộp an toàn với Google cùng email đã xác minh, liên kết khi `providerEmail = null`, và khóa concurrency `pessimistic_write` khi gỡ đồng thời Google + GitHub (`[204, 400 oauth_cannot_unlink_last_method]`).
- [ ] **Kiểm thử trình duyệt End-to-End cùng GitHub OAuth App thật & Frontend `react-project-base`** *(thực hiện sau khi hoàn tất phần FE)*

---

## 4. Tiêu chí hoàn tất GitHub OAuth BE (Definition of Done)

- [x] Toàn bộ 4 Phase phần BE trong [README.md](./README.md) đạt trạng thái `[x]`.
- [ ] Kịch bản trình duyệt E2E cùng GitHub OAuth App thật & FE vượt qua sau khi triển khai FE.
- [x] `yarn lint` và `yarn build` thoát với mã `0`.
