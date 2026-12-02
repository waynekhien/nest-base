# Phase 7 — Validate JWT Secrets khác nhau & Cấu hình `TRUST_PROXY`

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Ngăn lỗi cấu hình trùng `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET` ngay lúc khởi động, đồng thời cấu hình `trust proxy` cho Express để rate limit và IP client hoạt động chính xác khi triển khai sau Nginx, Cloudflare hoặc Load Balancer.

---

## 2. Checklist đầu việc & tác dụng

- [x] **Ràng buộc `JWT_ACCESS_SECRET !== JWT_REFRESH_SECRET`**
  - *Đã làm:* Bổ sung `.superRefine(...)` trên `envSchema` trong `src/config/env.validation.ts`.
  - *Tác dụng:* Fail-fast ngay lúc khởi động nếu vô tình đặt trùng 2 khóa ký access và refresh token.

- [x] **Hỗ trợ biến môi trường `TRUST_PROXY` cho Express**
  - *Đã làm:* Tạo helper thuần `src/common/util/parse-trust-proxy.util.ts` (`false`, `true`, số hop nguyên như `1`, hoặc preset Express); thêm `TRUST_PROXY` (mặc định `'false'`) vào `env.validation.ts` & `.env.example`; dùng `NestFactory.create<NestExpressApplication>(AppModule)` và gọi `app.set('trust proxy', parseTrustProxy(...))` trong `src/main.ts`.
  - *Tác dụng:* Giúp `@nestjs/throttler` và log đọc đúng IP thật từ `X-Forwarded-For` thay vì gom toàn bộ người dùng vào cùng 1 IP nội bộ của reverse proxy.

- [x] **Cập nhật tài liệu `README.md`**
  - *Đã làm:* Bổ sung `TRUST_PROXY` vào bảng biến môi trường và ghi chú ngưỡng rate limit cho `PATCH /api/v1/auth/change-password`.

---

## 3. Kết quả kiểm chứng

- [x] `yarn lint` (`0 warnings, 0 errors`), `yarn tsc --noEmit` (`0 errors`), `yarn build` pass.
- [x] Runtime kiểm thử tự động: đặt `JWT_ACCESS_SECRET === JWT_REFRESH_SECRET` làm app dừng sớm ngay lúc boot với lỗi rõ ràng; chạy với `TRUST_PROXY=1` tách biệt hoàn toàn bucket rate limit giữa 2 IP `X-Forwarded-For` khác nhau (`203.0.113.10` bị `429` ở lần thứ 11 trong khi `203.0.113.20` vẫn gọi bình thường).
