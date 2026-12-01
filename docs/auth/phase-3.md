# Phase 3 — Production Security Hardening & Observability

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Tăng cường bảo mật tầng HTTP (chống brute-force đăng nhập, cấu hình CORS theo allowlist, HTTP security headers, kiểm soát Swagger ở production, chuẩn hóa global prefix `/api/v1`), bổ sung truy vết log theo `X-Request-Id`, và tự động dọn bảng `refresh_tokens` đã hết hạn theo lịch.

---

## 2. Quyết định thiết kế đã chốt

- [x] **API Global Prefix:** Bổ sung global prefix `/api/v1` (`API_GLOBAL_PREFIX`) → `/api/v1/admin/*`, `/api/v1/public/*`, `/api/v1/auth/*` (Swagger UI giữ tại `/api/docs`).
- [x] **HTTP Logging:** Dùng NestJS `Logger` tích hợp sẵn kết hợp `RequestIdMiddleware` (`X-Request-Id`) và `HttpLoggingInterceptor` (gọn nhẹ, không thêm dependency logging ngoài).
- [x] **Dọn Refresh Token hết hạn:** Dùng `@nestjs/schedule` (`@Cron('0 3 * * *')`) chạy tự động hằng ngày trong `AuthService`.

---

## 3. Checklist đầu việc & tác dụng

### 3.1. Security Headers, CORS & Global Prefix
- [x] Cài đặt `helmet` và đăng ký trong `src/main.ts` (tự động bật chặt CSP khi tắt Swagger).
- [x] Tạo hằng số `src/common/constant/security.constant.ts`, helper `src/common/util/parse-cors-origins.util.ts`, và bổ sung `CORS_ORIGINS`, `SWAGGER_ENABLED`, `THROTTLE_TTL_MS`, `THROTTLE_LIMIT` (có default an toàn) vào `src/config/env.validation.ts` và `.env.example`.
- [x] Cấu hình `app.enableCors({ origin: parseCorsOrigins(...), credentials: true })` và `app.setGlobalPrefix('api/v1')` trong `src/main.ts`.

### 3.2. Rate Limiting (Chống Brute-Force)
- [x] Cài đặt `@nestjs/throttler`, bổ sung `TOO_MANY_REQUESTS` (`429 too_many_requests`) vào `server-exception-type.enum.ts` & `error-response.constant.ts`.
- [x] Đăng ký `ThrottlerModule.forRootAsync(...)` và global `ThrottlerGuard` (chạy trước `JwtAuthGuard` và `RbacGuard`) trong `src/app.module.ts`.
- [x] Áp dụng giới hạn chặt bằng `@Throttle(...)` trên `POST /api/v1/auth/login` (`10/phút`), `POST /api/v1/auth/register` (`5/phút`), `POST /api/v1/auth/refresh` (`20/phút`) và `@SkipThrottle()` trên `GET /api/v1/public/health`.

### 3.3. Kiểm soát Swagger theo môi trường
- [x] Chỉ mount Swagger UI (`/api/docs`) khi `SWAGGER_ENABLED` là `true` (hoặc mặc định bật khi `NODE_ENV !== 'production'` và tự ẩn ở `production`).

### 3.4. Observability (`X-Request-Id`, HTTP Logging & Error Logging)
- [x] Tạo `src/common/interface/request-with-id.interface.ts` và `src/common/middleware/request-id.middleware.ts` (tái sử dụng `X-Request-Id` hợp lệ hoặc sinh UUID v4, chặn log injection, gắn vào response header) đăng ký cho mọi route (`{*path}`).
- [x] Tạo `src/common/interceptor/http-logging.interceptor.ts` ghi log `[requestId] METHOD URL STATUS - durationMs` bằng NestJS `Logger('HTTP')`.
- [x] Nâng cấp `src/common/filter/all-exception.filter.ts` ghi log ngữ cảnh (`requestId`, `method`, `url`, `statusCode`, `errorCode`) cho cả lỗi `4xx` (`warn`) và `5xx` (`error` kèm stack trace & cause).

### 3.5. Dọn dẹp Refresh Token hết hạn
- [x] Cài đặt `@nestjs/schedule`, đăng ký `ScheduleModule.forRoot()` trong `src/app.module.ts` và thêm cron `@Cron('0 3 * * *')` `cleanupExpiredRefreshTokens()` trong `src/modules/auth/auth.service.ts` (chỉ xóa bản ghi `expiresAt < now`, giữ nguyên token còn hạn để bảo toàn Reuse Detection).

---

## 4. Kết quả kiểm chứng

- [x] `yarn lint` (`oxlint --type-aware`): `0 warnings, 0 errors` (93 files)
- [x] `yarn tsc --noEmit`: `0 errors`
- [x] `yarn build`: thành công
- [x] Runtime security checks:
  - `GET /api/v1/public/health` trả `200 OK` kèm security headers của `helmet` (`nosniff`, `SAMEORIGIN`, bỏ `X-Powered-By`) và `X-Request-Id`.
  - Đường dẫn cũ `/public/health` trả `404`; toàn bộ 13 đường dẫn trên `/api/docs-json` nằm dưới `/api/v1/*`.
  - `X-Request-Id` giữ lại ID hợp lệ và tự thay mới ID chứa ký tự không an toàn; HTTP logger ghi đúng `[requestId]` và không có cảnh báo Express 5.
  - `CORS_ORIGINS` cho phép origin hợp lệ và chặn origin ngoài danh sách.
  - `GET /api/v1/public/health` bỏ qua throttle; `POST /api/v1/auth/login` bị chặn ở request thứ 11 với `429 too_many_requests`.
  - `SWAGGER_ENABLED=false` ẩn `/api/docs` (`404`) và kích hoạt strict CSP của `helmet`.
