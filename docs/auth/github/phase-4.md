# Phase 4 — Cấu hình GitHub OAuth App, Swagger, Hardening & Kiểm chứng E2E

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ GitHub](./README.md) · [Tổng quan kiến trúc GitHub OAuth](./overview.md)

---

## 1. Mục tiêu

Chuẩn hóa hướng dẫn tạo và cấu hình GitHub OAuth App cho môi trường Local/Production, cập nhật Swagger & `README.md` gốc, rà soát bảo mật/chất lượng mã nguồn và hoàn tất kiểm chứng End-to-End GitHub giữa `nest-base` (BE) và `react-project-base` (FE).

---

## 2. Hướng dẫn cấu hình GitHub OAuth App

> **Lưu ý đặc thù của GitHub OAuth App:** Mỗi GitHub OAuth App chỉ cho phép khai báo **duy nhất 1** `Authorization callback URL`. Cần tạo **2 OAuth App riêng biệt** cho môi trường `local/dev` và `production`.

1. Truy cập **GitHub → Settings → Developer settings → OAuth Apps → New OAuth App**.
2. Điền thông tin ứng dụng:
   - **Application name:** ví dụ `Nest Base (Local)` hoặc `Nest Base`.
   - **Homepage URL:** `http://localhost:5173` (local) hoặc URL production của Frontend.
   - **Authorization callback URL:**
     - **Local (qua Vite dev proxy `VITE_API_BASE_URL=/api/v1`):**
       `http://localhost:5173/api/v1/auth/oauth/github/callback`
     - **Production:**
       `https://<domain-hoac-api>/api/v1/auth/oauth/github/callback`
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
- [ ] Xác minh `/api/docs` hiển thị đầy đủ giá trị `github` trong enum `:provider` trên tất cả endpoint `/api/v1/auth/oauth/*`.
- [ ] Cập nhật `nest-base/README.md` bổ sung nhóm biến môi trường `GITHUB_*` và hướng dẫn thiết lập GitHub OAuth App.
- [ ] Cập nhật trạng thái `[x]` trong [docs/auth/github/README.md](./README.md) và `phase-1.md` → `phase-4.md`.

### 3.2. Rà soát Bảo mật & `AGENTS.md`
- [ ] Kiểm tra không log `GITHUB_CLIENT_SECRET`, authorization `code`, `codeVerifier` hay GitHub `access_token` ra console/logger.
- [ ] Kiểm tra không lưu GitHub token vào DB; `providerAccountId` dùng `String(user.id)` thay vì `login`.
- [ ] Kiểm tra 0 `any`, không nuốt lỗi trong `try/catch`, không tạo file test mới.
- [ ] Chạy `yarn lint` (`0 warnings, 0 errors`) và `yarn build` sạch.

### 3.3. Kiểm chứng End-to-End GitHub (BE ↔ FE)
- [ ] **Đăng ký mới bằng GitHub (email công khai & email ẩn private):** Tạo tài khoản thành công (`hasPassword: false`), cấp phiên `HttpOnly Cookie`, `F5` giữ phiên.
- [ ] **Đăng nhập lại bằng GitHub:** Đăng nhập thẳng vào tài khoản cũ.
- [ ] **User bấm Cancel (Deny) trên trang cấp quyền GitHub:** Redirect về FE với `errorCode=oauth_access_denied`.
- [ ] **Tài khoản trùng email với user local chưa xác minh:** Từ chối `oauth_email_already_registered`, hiển thị hướng dẫn rõ trên FE.
- [ ] **Tài khoản trùng email với user Google đã xác minh:** Tự liên kết GitHub vào cùng user, `/account` hiển thị cả Google và GitHub.
- [ ] **Liên kết & Hủy liên kết GitHub từ `/account`:**
  - User local liên kết GitHub (kể cả khác email) → hiển thị trong danh sách liên kết → hủy liên kết (`204`) thành công.
  - User GitHub-only (`hasPassword: false`) bị chặn hủy liên kết GitHub (`400 oauth_cannot_unlink_last_method`); sau khi đặt mật khẩu (`POST /auth/set-password`) hoặc liên kết thêm Google thì hủy liên kết GitHub thành công.
- [ ] **Đa ngôn ngữ (`en` / `vi`):** Toàn bộ thông báo lỗi/thành công trả đúng ngôn ngữ theo `Accept-Language`.

---

## 4. Tiêu chí hoàn tất GitHub OAuth BE (Definition of Done)

- [ ] Toàn bộ 4 Phase trong [README.md](./README.md) đạt `[x]`.
- [ ] Tất cả kịch bản E2E GitHub & đa provider Google + GitHub vượt qua ổn định.
- [ ] `yarn lint` và `yarn build` thoát với mã `0`.
