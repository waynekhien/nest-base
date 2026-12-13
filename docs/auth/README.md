# Tiến độ phát triển — `nest-base` (Auth & Foundation)

File tổng dùng để theo dõi tiến độ chung của các phase. Quy ước:
- `[x]` — Đã hoàn thành và kiểm chứng
- `[ ]` — Chưa thực hiện

---

## Tổng quan các Phase

- [x] [Phase 1 — Database Migrations & Vá điểm khuyết hiện tại](./phase-1.md)
- [x] [Phase 2 — Phân quyền RBAC động & Mở rộng Auth](./phase-2.md)
- [x] [Phase 3 — Production Security Hardening & Observability](./phase-3.md)
- [x] [Phase 4 — Deployment Docker & Tài liệu hóa](./phase-4.md)
- [x] [Phase 5 — Giảm TTL Access Token (15m) & Index `refresh_tokens.expiresAt`](./phase-5.md)
- [x] [Phase 6 — Chống Timing Attack, Siết `change-password` & Chính sách mật khẩu](./phase-6.md)
- [x] [Phase 7 — Validate JWT Secrets khác nhau & Cấu hình `TRUST_PROXY`](./phase-7.md)
- [x] [Phase 8 — Vô hiệu hóa tức thì Access Token (`tokenVersion`) & Chuẩn hóa Reuse Detection (`replacedByTokenId`)](./phase-8.md)
- [x] [Phase 9 — Nâng cấp `HttpOnly Cookie` cho Refresh Token, Chống CSRF & Auth Hardening](./phase-9.md)

### Tài liệu mở rộng OAuth 2.0
- [x] [Google OAuth 2.0 / OIDC (kèm nền tảng OAuth chung & Thiết lập mật khẩu)](./google/README.md) ([Tổng quan](./google/overview.md)) *(hoàn tất BE; chờ E2E trình duyệt với FE)*
- [x] [GitHub OAuth 2.0 (Đăng nhập, Liên kết & Xử lý Private Email)](./github/README.md) ([Tổng quan](./github/overview.md)) *(hoàn tất BE; chờ E2E trình duyệt với FE)*

---

## Chi tiết nhanh theo từng Phase

### Phase 1 — Database Migrations & Vá điểm khuyết hiện tại ([chi tiết](./phase-1.md))
- [x] Cấu hình TypeORM `DataSource` cho CLI và tách validate biến môi trường DB
- [x] Tạo migration khởi tạo bảng `users` và `refresh_tokens` + thêm scripts `migration:*`
- [x] Thu hồi toàn bộ refresh token trong transaction khi đổi mật khẩu hoặc khóa user (`isActive = false`)
- [x] Sửa cập nhật từng phần trong `UserService.update` và hỗ trợ `description: null`
- [x] Bỏ bọc JSON cho HTTP `204 No Content` trong `ResponseInterceptor`
- [x] Gỡ `enableImplicitConversion: true` và bật `app.enableShutdownHooks()` trong `main.ts`

### Phase 2 — Phân quyền RBAC động & Mở rộng Auth ([chi tiết](./phase-2.md))
- [x] Tách bảng RBAC động (`roles`, `permissions`, `role_permissions`, `user_roles`) kèm migration và dữ liệu quyền/vai trò hệ thống mặc định
- [x] Tạo `@Roles()`, `@RequirePermissions()` và `RbacGuard` toàn cục (nạp `roles.permissions` trực tiếp từ DB trong `JwtAccessStrategy`)
- [x] Xây dựng `RoleModule` quản lý động `/admin/roles` và `/admin/roles/permissions` (bảo vệ system roles)
- [x] Áp dụng phân quyền chi tiết cho `UserController`, chặn tự xóa chính mình, hỗ trợ gán `roleCodes` và bộ lọc `search`, `isActive`, `role` trên `GET /admin/users`
- [x] Bổ sung các endpoint Auth dùng chung: `POST /auth/register`, `POST /auth/logout-all`, `PATCH /auth/change-password`, `PATCH /auth/me`
- [x] Tách prefix định tuyến API thành `/admin/*` (`users`, `roles`), `/public/*` (`health` và các module public) và giữ `/auth/*` dùng chung qua `RouterModule`

### Phase 3 — Production Security Hardening & Observability ([chi tiết](./phase-3.md))
- [x] Thêm global prefix `/api/v1` cho toàn bộ API (`/api/v1/admin/*`, `/api/v1/public/*`, `/api/v1/auth/*`)
- [x] Tích hợp `helmet` security headers
- [x] Cấu hình `CORS_ORIGINS` qua biến môi trường thay vì mở toàn bộ
- [x] Tích hợp rate limiting (`@nestjs/throttler`) — siết chặt cho `/api/v1/auth/login`, `/api/v1/auth/register`, `/api/v1/auth/refresh` và miễn trừ `/api/v1/public/health`
- [x] Thêm `SWAGGER_ENABLED` để bật/tắt Swagger theo môi trường (mặc định tắt ở `production`)
- [x] Bổ sung `RequestIdMiddleware` (`X-Request-Id`), `HttpLoggingInterceptor` và nâng cấp `AllExceptionFilter` log lỗi 4xx/5xx kèm ngữ cảnh
- [x] Thêm cron job `@nestjs/schedule` chạy hằng ngày lúc 03:00 xóa các bản ghi `refresh_tokens` đã hết hạn

### Phase 4 — Deployment Docker & Tài liệu hóa ([chi tiết](./phase-4.md))
- [x] Tạo multi-stage `Dockerfile` và `.dockerignore`
- [x] Cập nhật `docker-compose.yml` bổ sung cấu hình chạy app production (`profile: prod`)
- [x] Viết lại `README.md` phản ánh đúng kiến trúc, env, migration, RBAC và luồng Auth của `nest-base`

### Phase 5 — Giảm TTL Access Token (15m) & Index `refresh_tokens.expiresAt` ([chi tiết](./phase-5.md))
- [x] Gắn `@Index()` trên `refresh_tokens.expiresAt` kèm migration tối ưu cron dọn dẹp token hết hạn
- [x] Thu hồi luôn refresh token nếu phát hiện user bị `deactivated` khi gọi `/api/v1/auth/refresh`
- [x] Giảm thời hạn `JWT_ACCESS_EXPIRES_IN` xuống `15m` trong `.env.example` và `.env`

### Phase 6 — Chống Timing Attack, Siết `change-password` & Chính sách mật khẩu ([chi tiết](./phase-6.md))
- [x] Chống timing attack (email enumeration) trong `POST /api/v1/auth/login` bằng dummy bcrypt hash
- [x] Siết `@Throttle` (`5/phút`) và chặn `newPassword === currentPassword` (`400 password_unchanged`) trên `PATCH /api/v1/auth/change-password`
- [x] Tạo validator `@IsValidPassword()` kiểm tra tối thiểu 8 ký tự, tối đa 72 bytes UTF-8 và độ mạnh mật khẩu (chữ hoa, chữ thường, chữ số, không khoảng trắng đầu/cuối)
- [x] Cập nhật atomic cho `POST /api/v1/auth/logout`

### Phase 7 — Validate JWT Secrets khác nhau & Cấu hình `TRUST_PROXY` ([chi tiết](./phase-7.md))
- [x] Ràng buộc `JWT_ACCESS_SECRET !== JWT_REFRESH_SECRET` trong `env.validation.ts`
- [x] Bổ sung biến `TRUST_PROXY` và cấu hình Express `trust proxy` trong `main.ts` cho reverse proxy / rate limiting
- [x] Cập nhật `README.md` gốc đồng bộ biến môi trường mới

### Phase 8 — Vô hiệu hóa tức thì Access Token (`tokenVersion`) & Chuẩn hóa Reuse Detection (`replacedByTokenId`) ([chi tiết](./phase-8.md))
- [x] Thêm cột `users.tokenVersion` (`int`, default `0`) kèm migration `AddUserTokenVersion1796824920000`, nhúng vào `JwtAccessPayload` và kiểm tra trong `JwtAccessStrategy`
- [x] Tăng nguyên tử `tokenVersion` cùng transaction thu hồi `refresh_tokens` khi `logout-all`, `change-password`, `reuse_detected`, hoặc admin đổi mật khẩu / khóa tài khoản (giữ nguyên khi `logout` 1 thiết bị)
- [x] Thêm cột `refresh_tokens.replacedByTokenId` kèm migration `AddRefreshTokenReplacedBy1796825980000` để phân biệt token xoay vòng bị tái sử dụng (`reuse_detected`) với token đã thu hồi chủ động (tránh tăng kép `tokenVersion` và đá nhầm phiên mới)

### Phase 9 — Nâng cấp `HttpOnly Cookie` cho Refresh Token, Chống CSRF & Auth Hardening ([chi tiết](./phase-9.md))
- [x] Tích hợp `cookie-parser`, cấu hình biến môi trường `AUTH_COOKIE_*` và siết `CORS_ORIGINS` không được dùng `*` ở `production`
- [x] Chuyển `refreshToken` sang `HttpOnly Cookie` (`Path=/api/v1/auth`) cho `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `/auth/change-password`; bỏ `refreshToken` khỏi JSON request/response và xóa `RefreshTokenDto`
- [x] Cập nhật `POST /api/v1/auth/register` chỉ tạo tài khoản và trả về `UserResponseDto` (không tự cấp phiên hay đặt cookie)
- [x] Tạo `CookieCsrfGuard` (`X-Requested-With: XMLHttpRequest`, `Sec-Fetch-Site`, `Origin`/`Referer`) bảo vệ `/auth/refresh` và `/auth/logout` với mã lỗi `403 csrf_validation_failed`
- [x] Hoàn tất 3 mục hardening: kiểm tra `user.isActive` trước `revokedAt` khi refresh, gắn `Cache-Control: no-store` cho `/api/v1/auth/*`, và siết regex `JWT_EXPIRES_IN_PATTERN` bắt buộc có đơn vị thời gian
