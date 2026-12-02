# Phase 5 — Giảm TTL Access Token (15m) & Index `refresh_tokens.expiresAt`

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Rút ngắn thời hạn sống của JWT access token xuống `15m` để giảm cửa sổ rủi ro khi lộ token, thu hồi sạch refresh token nếu phát hiện tài khoản đã bị vô hiệu hóa lúc làm mới token, và thêm index trên `refresh_tokens.expiresAt` để tối ưu cron dọn dẹp token hết hạn.

*(Không thêm `tokenVersion` để giữ bảng `users` gọn nhẹ và tương thích hoàn toàn với access token ngắn hạn `15m`.)*

---

## 2. Checklist đầu việc & tác dụng

- [x] **Thêm `@Index()` trên `refresh_tokens.expiresAt` & Migration**
  - *Đã làm:* Gắn `@Index()` trong `src/common/entity/refresh-token.entity.ts` và tạo migration `src/database/migrations/1796178339574-add-refresh-token-expires-at-index.ts`.
  - *Tác dụng:* Cron `cleanupExpiredRefreshTokens()` (`WHERE "expiresAt" < now()`) dùng index scan thay vì full table scan.

- [x] **Thu hồi luôn refresh token khi user `deactivated` lúc gọi `/api/v1/auth/refresh`**
  - *Đã làm:* Trong `AuthService.executeRefreshRotation`, đánh dấu `revokedAt = new Date()` trước khi trả trạng thái `deactivated`.
  - *Tác dụng:* Đảm bảo refresh token của tài khoản bị khóa trực tiếp trong DB cũng bị đánh dấu thu hồi sạch sẽ.

- [x] **Giảm `JWT_ACCESS_EXPIRES_IN` xuống `15m`**
  - *Đã làm:* Cập nhật `JWT_ACCESS_EXPIRES_IN=15m` trong `.env.example` và `.env`.
  - *Tác dụng:* Giới hạn thời gian sống của access token ở mức 15 phút theo chuẩn bảo mật khuyến nghị.

---

## 3. Kết quả kiểm chứng

- [x] `yarn lint` (`0 warnings, 0 errors`), `yarn tsc --noEmit` (`0 errors`), `yarn build` pass.
- [x] Migration `1796178339574-add-refresh-token-expires-at-index` chạy thành công trên `nest_base` và `migration:generate --check` trả về `No changes in database schema were found`.
