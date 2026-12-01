# Tiến độ phát triển — `nest-base` (Auth & Foundation)

File tổng dùng để theo dõi tiến độ chung của các phase. Quy ước:
- `[x]` — Đã hoàn thành và kiểm chứng
- `[ ]` — Chưa thực hiện

---

## Tổng quan các Phase

- [x] [Phase 1 — Database Migrations & Vá điểm khuyết hiện tại](./phase-1.md)
- [ ] [Phase 2 — Phân quyền RBAC & Mở rộng Auth](./phase-2.md)
- [ ] [Phase 3 — Production Security Hardening & Observability](./phase-3.md)
- [ ] [Phase 4 — Deployment Docker & Tài liệu hóa](./phase-4.md)

---

## Chi tiết nhanh theo từng Phase

### Phase 1 — Database Migrations & Vá điểm khuyết hiện tại ([chi tiết](./phase-1.md))
- [x] Cấu hình TypeORM `DataSource` cho CLI và tách validate biến môi trường DB
- [x] Tạo migration khởi tạo bảng `users` và `refresh_tokens` + thêm scripts `migration:*`
- [x] Thu hồi toàn bộ refresh token trong transaction khi đổi mật khẩu hoặc khóa user (`isActive = false`)
- [x] Sửa cập nhật từng phần trong `UserService.update` và hỗ trợ `description: null`
- [x] Bỏ bọc JSON cho HTTP `204 No Content` trong `ResponseInterceptor`
- [x] Gỡ `enableImplicitConversion: true` và bật `app.enableShutdownHooks()` trong `main.ts`

### Phase 2 — Phân quyền RBAC & Mở rộng Auth ([chi tiết](./phase-2.md))
- [ ] Thêm `UserRole` (`ADMIN`, `USER`) vào entity `User`, migration, DTO và JWT payload
- [ ] Tạo `@Roles()` decorator và `RolesGuard` đăng ký global sau `JwtAuthGuard`
- [ ] Áp dụng phân quyền `ADMIN` cho `UserController` và chặn admin tự xóa chính mình
- [ ] Bổ sung các endpoint Auth: `POST /auth/register`, `POST /auth/logout-all`, `PATCH /auth/change-password`, `PATCH /auth/me`
- [ ] (Tuỳ chọn) Mở rộng filter/search cho `GET /users`

### Phase 3 — Production Security Hardening & Observability ([chi tiết](./phase-3.md))
- [ ] Tích hợp `helmet` security headers
- [ ] Cấu hình `CORS_ORIGINS` qua biến môi trường thay vì mở toàn bộ
- [ ] Tích hợp rate limiting (`@nestjs/throttler`) — siết chặt cho `/auth/login`, `/auth/register`, `/auth/refresh`
- [ ] Thêm `SWAGGER_ENABLED` để bật/tắt Swagger theo môi trường
- [ ] Bổ sung `X-Request-Id`, HTTP request logging và nâng cấp `AllExceptionFilter` log lỗi 5xx
- [ ] Cơ chế dọn dẹp các bản ghi `refresh_tokens` đã hết hạn

### Phase 4 — Deployment Docker & Tài liệu hóa ([chi tiết](./phase-4.md))
- [ ] Tạo multi-stage `Dockerfile` và `.dockerignore`
- [ ] Cập nhật `docker-compose.yml` bổ sung cấu hình chạy app production
- [ ] Viết lại `README.md` phản ánh đúng kiến trúc, env, migration và luồng Auth của `nest-base`
