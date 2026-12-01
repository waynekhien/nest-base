# Phase 3 — Production Security Hardening & Observability

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Tăng cường bảo mật tầng HTTP (chống brute-force đăng nhập, cấu hình CORS an toàn, security headers, kiểm soát Swagger ở production), bổ sung truy vết log theo `requestId`, và ngăn bảng `refresh_tokens` phình to theo thời gian.

---

## 2. Điểm cần chốt trước khi triển khai

- [ ] **API Prefix / Versioning:** Giữ nguyên route gốc (`/auth`, `/users`, `/health`) hay dùng global prefix `/api/v1` (loại trừ `/health`)?
- [ ] **Structured Logging:** Dùng `nestjs-pino` (JSON structured logs chuẩn production) hay giữ NestJS `Logger` mặc định kèm middleware `X-Request-Id` để nhẹ dependency?
- [ ] **Cơ chế dọn Refresh Token hết hạn:** Dùng cron job tự động trong app (`@nestjs/schedule`) hay CLI script chạy bằng cron ngoài/Docker job?

---

## 3. Checklist đầu việc dự kiến

### 3.1. Security Headers & CORS
- [ ] Cài đặt `helmet` và đăng ký `app.use(helmet())` trong `src/main.ts`.
- [ ] Thêm biến `CORS_ORIGINS` vào `src/config/env.validation.ts` và `.env.example`.
- [ ] Cấu hình `app.enableCors({ origin: ..., credentials: true })` theo danh sách origin hợp lệ thay vì mở toàn bộ.

### 3.2. Rate Limiting (Chống Brute-Force)
- [ ] Cài đặt `@nestjs/throttler`.
- [ ] Thêm `THROTTLE_TTL_MS`, `THROTTLE_LIMIT` vào `src/config/env.validation.ts` và `.env.example`.
- [ ] Đăng ký `ThrottlerModule.forRootAsync(...)` và global `ThrottlerGuard` trong `src/app.module.ts`.
- [ ] Áp dụng ngưỡng chặt hơn bằng `@Throttle(...)` trên `POST /auth/login`, `POST /auth/register`, `POST /auth/refresh` và `@SkipThrottle()` trên `GET /health`.

### 3.3. Kiểm soát Swagger theo môi trường
- [ ] Thêm biến `SWAGGER_ENABLED` vào `src/config/env.validation.ts` và `.env.example`.
- [ ] Chỉ khởi tạo Swagger UI (`/api/docs`) trong `src/main.ts` khi `SWAGGER_ENABLED === true`.

### 3.4. Observability (Request ID & Logging)
- [ ] Tạo middleware hoặc interceptor gắn `X-Request-Id` cho mọi request/response.
- [ ] Thiết lập HTTP request/response logging (method, url, statusCode, duration, requestId) theo lựa chọn logging đã chốt.
- [ ] Nâng cấp `src/common/filter/all-exception.filter.ts` để ghi log ngữ cảnh (`requestId`, `method`, `url`, stack trace) cho cả các `HttpException` nhóm `5xx`.

### 3.5. Dọn dẹp Refresh Token hết hạn
- [ ] Bổ sung cơ chế xóa định kỳ các bản ghi `refresh_tokens` có `expiresAt < now()` (cron job hoặc CLI script trong `src/database/`).

---

## 4. Tiêu chí kiểm chứng (Verification)

- [ ] `yarn lint` (`0 warnings, 0 errors`), `yarn tsc --noEmit` (`0 errors`), `yarn build` thành công.
- [ ] Response trả về đầy đủ security headers của `helmet` và header `X-Request-Id`.
- [ ] Gọi vượt ngưỡng `POST /auth/login` trả về `429 Too Many Requests` đúng format `HttpErrorResponseDto`.
- [ ] Khi đặt `SWAGGER_ENABLED=false`, truy cập `/api/docs` trả `404`.
- [ ] Origin ngoài danh sách `CORS_ORIGINS` bị chặn đúng chính sách CORS.
