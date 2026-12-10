# Phase 9 — Nâng cấp `HttpOnly Cookie` cho Refresh Token, Chống CSRF & Auth Hardening

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Nâng cấp cơ chế truyền tải và lưu trữ `refreshToken` sang `HttpOnly Cookie` nhằm ngăn mã độc XSS đánh cắp refresh token dài ngày (`7d`), đồng thời bổ sung bảo vệ CSRF cho các endpoint đọc cookie, chuẩn hóa hành vi đăng ký không tự cấp phiên và hoàn tất 3 hạng mục hardening còn lại của module Auth.

---

## 2. Checklist đầu việc & tác dụng

- [x] **Tích hợp `cookie-parser` và cấu hình Cookie linh hoạt qua biến môi trường**
  - *Đã làm:*
    - Cài đặt `cookie-parser` + `@types/cookie-parser`, đăng ký `app.use(cookieParser())` trong `src/main.ts` và thêm cấu hình Swagger `.addCookieAuth(...)`.
    - Bổ sung 4 biến môi trường trong `src/config/env.validation.ts` và `.env.example`: `AUTH_COOKIE_NAME` (mặc định `refresh_token`), `AUTH_COOKIE_SAME_SITE` (`lax` | `strict` | `none`, mặc định `lax`), `AUTH_COOKIE_SECURE` (mặc định tự bật ở `production`), `AUTH_COOKIE_DOMAIN` (tùy chọn).
    - Ràng buộc chéo lúc khởi động: cấm `AUTH_COOKIE_SAME_SITE=none` khi `secure=false`, và cấm `CORS_ORIGINS=*` hoặc rỗng khi `NODE_ENV=production`.
    - Tách các hàm cookie type-safe vào `src/common/util/auth-cookie.util.ts` và interface `src/common/interface/auth-cookie-config.interface.ts` (`httpOnly: true`, `path: '/api/v1/auth'`).

- [x] **Chuyển `refreshToken` hoàn toàn sang `HttpOnly Cookie` và tách `register` không tạo phiên**
  - *Đã làm:*
    - Cập nhật `JwtRefreshStrategy` đọc token từ `request.cookies[AUTH_COOKIE_NAME]` thay vì JSON body.
    - Cập nhật `JwtRefreshGuard` tự động `clearRefreshTokenCookie` trên response `401` nếu request có gửi cookie hết hạn/không hợp lệ.
    - `POST /api/v1/auth/login` và `POST /api/v1/auth/refresh`: đặt/xoay vòng `refreshToken` qua `Set-Cookie` (`HttpOnly`) với `expires`/`maxAge` khớp hạn JWT và loại bỏ `refreshToken` khỏi `LoginResponseDto` / `RefreshTokenResponseDto`.
    - `POST /api/v1/auth/logout`, `POST /api/v1/auth/logout-all`, `PATCH /api/v1/auth/change-password`: tự động gửi `Clear-Cookie` khớp đúng `path`/`sameSite`/`secure`/`domain` (và cả khi `/refresh` hoặc `/logout` từ chối vì `invalid_refresh_token` / `user_deactivated`).
    - Xóa `RefreshTokenDto` (body của `/refresh` và `/logout` giờ để trống) và cập nhật `POST /api/v1/auth/register` chỉ tạo tài khoản + trả `UserResponseDto` (`201 Created`, không cấp token hay đặt cookie).

- [x] **Bổ sung `CookieCsrfGuard` chống CSRF cho các endpoint đọc Cookie**
  - *Đã làm:*
    - Tạo `src/common/guard/cookie-csrf.guard.ts`, thêm mã lỗi `403 csrf_validation_failed` trong `ServerExceptionType` & `ERROR_RESPONSE`.
    - Áp dụng `@UseGuards(CookieCsrfGuard, JwtRefreshGuard)` cho `POST /api/v1/auth/refresh` và `POST /api/v1/auth/logout`.
    - Kiểm tra 2 lớp: bắt buộc header `X-Requested-With: XMLHttpRequest`, chặn `Sec-Fetch-Site: cross-site` (khi `SameSite !== 'none'`), và đối chiếu `Origin`/`Referer` với `CORS_ORIGINS`.

- [x] **Hoàn thiện 3 hạng mục Auth Hardening còn tồn đọng**
  - *Đã làm:*
    - Sửa thứ tự kiểm tra trong `AuthService.executeRefreshRotation`: kiểm tra `user.isActive` **trước** `tokenRecord.revokedAt` để tài khoản bị khóa luôn nhận đúng `403 user_deactivated` thay vì `401 invalid_refresh_token`.
    - Gắn `noStoreCacheMiddleware` (`Cache-Control: no-store`) cho toàn bộ `AuthController` trong `src/app.module.ts`.
    - Siết regex `JWT_EXPIRES_IN_PATTERN` trong `src/common/constant/auth.constant.ts` bắt buộc khai báo rõ đơn vị thời gian (`15m`, `7d`, `900s`…).

---

## 3. Kết quả kiểm chứng

- [x] `yarn lint` (`oxlint --type-aware src/ test/`): `0 warnings, 0 errors` (107 files).
- [x] `yarn build` (`nest build`): biên dịch sạch không lỗi.
- [x] Kiểm chứng runtime `validateEnv`, `CookieCsrfGuard` và `auth-cookie.util` trên bản build `dist/`.
- [ ] Kiểm thử End-to-End FE ↔ BE trên trình duyệt sau khi khởi động PostgreSQL local / môi trường staging (theo mục Manual Verification).
