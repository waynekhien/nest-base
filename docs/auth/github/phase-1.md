# Phase 1 — Biến môi trường GitHub (`GITHUB_*`) & Kiểm tra hạ tầng OAuth dùng chung

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ GitHub](./README.md) · [Tổng quan kiến trúc GitHub OAuth](./overview.md)

---

## 1. Mục tiêu

Khai báo và validate chặt chẽ nhóm biến môi trường cho GitHub OAuth 2.0 (`GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`), bổ sung hằng số giao thức GitHub vào `oauth.constant.ts`, và xác nhận hạ tầng OAuth đa nhà cung cấp đã sẵn sàng hỗ trợ `OAuthProvider.GITHUB`.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- **Điều kiện tiên quyết:** Hạ tầng OAuth dùng chung (Phase 1–4 của [docs/auth/google/README.md](../google/README.md)) đã hoàn tất, trong đó `OAuthProvider.GITHUB` đã tồn tại trong enum PostgreSQL `oauth_accounts_provider_enum` (không cần tạo migration DB mới).
- Tuân thủ [AGENTS.md](../../../AGENTS.md): không magic strings/numbers, cấm `any`, giữ hậu tố `.js` chuẩn ESM.
- Quy tắc **All-or-Nothing** cho nhóm GitHub: hoặc khai báo đủ 3 biến `GITHUB_*`, hoặc cùng để trống (cho phép chạy dự án chỉ bật Google, chỉ bật GitHub, bật cả 2, hoặc tắt cả 2).

---

## 3. Checklist đầu việc chi tiết

### 3.1. Hằng số Giao thức GitHub (`src/common/constant/oauth.constant.ts`)
- [x] **Bổ sung nhóm hằng số GitHub OAuth 2.0**
  - *Công việc:* Export các hằng số:
    - `GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize'`
    - `GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token'`
    - `GITHUB_USER_URL = 'https://api.github.com/user'`
    - `GITHUB_USER_EMAILS_URL = 'https://api.github.com/user/emails'`
    - `GITHUB_OAUTH_SCOPES = ['read:user', 'user:email'] as const`
    - `GITHUB_API_ACCEPT_HEADER = 'application/vnd.github+json'`
    - `GITHUB_JSON_ACCEPT_HEADER = 'application/json'`
    - `GITHUB_USER_AGENT = 'nest-base'`
    - `GITHUB_NOREPLY_EMAIL_SUFFIX = '@users.noreply.github.com'`
  - *Tác dụng:* Tập trung toàn bộ hằng số GitHub tại một file duy nhất, không hardcode URL hay header trong client.

### 3.2. Validate Biến môi trường GitHub (`env.validation.ts` & `.env.example`)
- [x] **Cập nhật `src/config/env.validation.ts`**
  - *Công việc:*
    - Thêm 3 biến tùy chọn (dùng `optionalNonEmptyStringFromEnv`): `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_CALLBACK_URL`.
    - Trong `.superRefine()`:
      1. Kiểm tra nhóm GitHub phải khai báo đủ cả 3 hoặc cùng bỏ trống; kiểm tra `GITHUB_CALLBACK_URL` là URL `http`/`https` hợp lệ.
      2. Cập nhật điều kiện `hasAnyOAuthProvider = hasGoogleConfig || hasGithubConfig` để bắt buộc `OAUTH_STATE_SECRET` (≥ 32 ký tự, khác 2 JWT secrets) và `OAUTH_FRONTEND_CALLBACK_URL` khi bật Google **hoặc** GitHub.
  - *Tác dụng:* Đảm bảo fail-fast mọi cấu hình GitHub thiếu/sai lúc khởi động và hỗ trợ chạy độc lập GitHub kể cả khi Google chưa cấu hình.

- [x] **Cập nhật `.env.example`**
  - *Công việc:* Bổ sung `GITHUB_CLIENT_ID=`, `GITHUB_CLIENT_SECRET=`, `GITHUB_CALLBACK_URL=` kèm chú thích mẫu local qua Vite proxy (`http://localhost:5173/api/v1/auth/oauth/github/callback`).

---

## 4. Danh sách file dự kiến chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Sửa | `src/common/constant/oauth.constant.ts` | Thêm hằng số URLs, scopes, headers và noreply suffix của GitHub |
| Sửa | `src/config/env.validation.ts` | Validate all-or-nothing cho nhóm `GITHUB_*` |
| Sửa | `.env.example` | Thêm mẫu biến môi trường GitHub |

---

## 5. Tiêu chí hoàn thành Phase 1

- [x] `validateEnv` vượt qua cho cả 4 tổ hợp: tắt cả 2, chỉ bật Google, chỉ bật GitHub, và bật cả 2; báo lỗi rõ ràng nếu thiếu 1 trong 3 biến `GITHUB_*`, URL không hợp lệ hoặc bật GitHub mà thiếu `OAUTH_STATE_SECRET`.
- [x] `yarn lint` (`0 warnings, 0 errors`, 146 files) và `yarn build` pass sạch.
