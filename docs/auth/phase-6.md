# Phase 6 — Chống Timing Attack, Siết `change-password` & Chính sách mật khẩu

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Ngăn dò email tồn tại qua thời gian phản hồi khi đăng nhập, siết bảo mật cho `PATCH /api/v1/auth/change-password`, chuẩn hóa chính sách độ mạnh & giới hạn 72 bytes UTF-8 cho mật khẩu mới, và cập nhật atomic cho `POST /api/v1/auth/logout`.

---

## 2. Checklist đầu việc & tác dụng

- [x] **Chống Timing Attack trong `POST /api/v1/auth/login`**
  - *Đã làm:* Thêm hằng số `DUMMY_BCRYPT_HASH` (bcrypt 10 rounds) trong `src/common/constant/auth.constant.ts` và chạy `verifyPassword(loginDto.password, DUMMY_BCRYPT_HASH)` khi `!user` trong `AuthService.login`.
  - *Tác dụng:* Cân bằng thời gian phản hồi giữa email tồn tại và không tồn tại, tránh bị dò email đã đăng ký.

- [x] **Siết bảo mật `PATCH /api/v1/auth/change-password`**
  - *Đã làm:* Thêm `AUTH_CHANGE_PASSWORD_THROTTLE` (`5/phút`), gắn `@Throttle` + `@ApiTooManyRequestsResponse` trên `AuthController.changePassword`; thêm mã lỗi `PASSWORD_UNCHANGED` (`400`) và chặn `newPassword === currentPassword` sau khi đã xác thực `currentPassword`.
  - *Tác dụng:* Chống brute-force mật khẩu hiện tại và tránh đổi trùng mật khẩu cũ gây revoke nhầm phiên.

- [x] **Chuẩn hóa chính sách mật khẩu với `@IsValidPassword()`**
  - *Đã làm:* Tạo `src/common/decorator/is-valid-password.decorator.ts` kiểm tra độ dài tối thiểu 8 ký tự, tối đa 72 bytes UTF-8 (`Buffer.byteLength`), có chữ hoa, chữ thường, chữ số và không có khoảng trắng đầu/cuối; áp dụng cho `RegisterDto`, `ChangePasswordDto.newPassword`, `CreateUserDto` (giữ nguyên `LoginDto` và `currentPassword` linh hoạt cho mật khẩu cũ).
  - *Tác dụng:* Chặn mật khẩu yếu, mật khẩu toàn khoảng trắng và tránh bcrypt âm thầm cắt chuỗi UTF-8 vượt quá 72 bytes.

- [x] **Cập nhật atomic cho `POST /api/v1/auth/logout`**
  - *Đã làm:* Thay `save()` bằng `refreshTokenRepository.update({ id, userId, revokedAt: IsNull() }, { revokedAt: new Date() })` trong `AuthService.logout`.
  - *Tác dụng:* Đảm bảo idempotent và an toàn khi client gửi 2 yêu cầu đăng xuất đồng thời.

---

## 3. Kết quả kiểm chứng

- [x] `yarn lint` (`0 warnings, 0 errors`), `yarn tsc --noEmit` (`0 errors`), `yarn build` pass.
- [x] Runtime kiểm thử tự động: từ chối toàn bộ 6 mẫu mật khẩu không hợp lệ (toàn khoảng trắng, thiếu hoa/thường/số, khoảng trắng đầu, chuỗi tiếng Việt > 72 bytes) với `422`; `logout` đồng thời trả `204` an toàn; `change-password` chặn trùng mật khẩu (`400 password_unchanged`), ưu tiên kiểm tra mật khẩu cũ (`400 invalid_current_password`) và giới hạn 5 req/phút (`429`); login email không tồn tại vẫn thực thi bcrypt hash.
