# `nest-base`

Production-ready **NestJS 12** starter template với **TypeScript 6 (strict ESM)**, **PostgreSQL 17 + TypeORM Migrations**, **JWT Authentication (Access/Refresh Token Rotation & Reuse Detection)**, **Dynamic RBAC (`roles` & `permissions`)**, **Security Hardening** và **Docker multi-stage build**.

---

## Tính năng cốt lõi

- **Nền tảng & Cấu hình:**
  - NestJS 12 + TypeScript 6 (`strict: true`, `module: nodenext`, ESM).
  - Validate biến môi trường bằng **Zod v4** ngay lúc khởi động (`src/config/env.validation.ts`).
  - **TypeORM 1.1 + PostgreSQL 17** với CLI Migrations (`data-source.ts`, `migration:run`, `migration:generate`, `migration:revert`).
  - Chuẩn hóa response thành công (`ResponseInterceptor`, tự động bỏ qua bọc JSON cho `204 No Content` và `@RawResponse()`) và response lỗi tập trung (`AllExceptionFilter`, `ServerException`).
  - **Swagger UI** tại `/api/docs` (tự động bật ở `development`, tắt mặc định ở `production`, điều khiển qua `SWAGGER_ENABLED`).
- **Xác thực & Phân quyền động (Auth & RBAC):**
  - **JWT Access + Refresh Token Rotation** với pessimistic lock và **Reuse Detection** (phát hiện dùng lại token đã thu hồi sẽ tự động khóa toàn bộ phiên đăng nhập của user).
  - Tự động thu hồi toàn bộ refresh token trong cùng transaction khi đổi mật khẩu hoặc vô hiệu hóa tài khoản (`isActive = false`).
  - **RBAC động** tách 4 bảng `roles`, `permissions`, `role_permissions`, `user_roles` với mã quyền theo chuẩn `<module>.<action>`. Quyền được nạp trực tiếp từ DB qua `JwtAccessStrategy` nên thay đổi vai trò/quyền có hiệu lực ngay lập tức.
  - Quản lý vai trò/quyền động qua API (`/api/v1/admin/roles`, `/api/v1/admin/roles/permissions`) kèm cơ chế bảo vệ vai trò hệ thống (`admin`, `user`).
- **Định tuyến rõ ràng:** Global prefix `/api/v1` kết hợp `RouterModule`:
  - `/api/v1/auth/*` — API xác thực dùng chung (`register`, `login`, `refresh`, `logout`, `logout-all`, `change-password`, `me`).
  - `/api/v1/admin/*` — API quản trị (`users`, `roles`).
  - `/api/v1/public/*` — API công khai/client (`health` và các module public mở rộng).
- **Bảo mật & Vận hành (Production Hardening):**
  - `helmet` security headers (bật strict CSP khi tắt Swagger), `CORS_ORIGINS` allowlist, `@nestjs/throttler` rate limiting (siết chặt `login`, `register`, `refresh`; miễn trừ `health`).
  - `RequestIdMiddleware` (`X-Request-Id` chống log injection), `HttpLoggingInterceptor` và log lỗi ngữ cảnh 4xx/5xx trong `AllExceptionFilter`.
  - Graceful shutdown (`app.enableShutdownHooks()`) và cron job `@nestjs/schedule` chạy lúc `03:00` hằng ngày dọn `refresh_tokens` đã quá hạn.

---

## Cấu trúc thư mục

Tuân thủ nghiêm các quy tắc kiến trúc trong [AGENTS.md](./AGENTS.md):

```text
nest-base/
├── docs/auth/                 # Tài liệu theo dõi tiến độ các phase
├── src/
│   ├── common/
│   │   ├── constant/          # Hằng số dùng chung (auth, rbac, security, error-response...)
│   │   ├── decorator/         # @Public, @Roles, @RequirePermissions, @CurrentUser, @RawResponse...
│   │   ├── dto/               # DTO dùng chung (phân trang, SuccessResponseDto, HttpErrorResponseDto...)
│   │   ├── entity/            # TypeORM entities (User, RefreshToken, Role, Permission)
│   │   ├── enum/              # PermissionCode, ServerExceptionType
│   │   ├── exception/         # ServerException
│   │   ├── filter/            # AllExceptionFilter
│   │   ├── guard/             # JwtAuthGuard, JwtRefreshGuard, RbacGuard
│   │   ├── interceptor/       # HttpLoggingInterceptor, ResponseInterceptor
│   │   ├── interface/         # Typed interfaces (JWT payloads, RequestWithId...)
│   │   ├── middleware/        # RequestIdMiddleware
│   │   ├── strategy/          # JwtAccessStrategy, JwtRefreshStrategy
│   │   └── util/              # Hàm tiện ích thuần (hash, verify, pagination, CORS parser...)
│   ├── config/                # Validate & nạp biến môi trường (Zod)
│   ├── database/
│   │   ├── migrations/        # TypeORM migrations
│   │   ├── data-source.ts     # DataSource độc lập cho TypeORM CLI
│   │   ├── database.module.ts
│   │   └── database-status.logger.ts
│   ├── modules/
│   │   ├── auth/              # /api/v1/auth/*
│   │   ├── health/            # /api/v1/public/health
│   │   ├── role/              # /api/v1/admin/roles/*
│   │   └── user/              # /api/v1/admin/users/*
│   ├── app.module.ts
│   └── main.ts
├── Dockerfile                 # Multi-stage production build (Node 24 Alpine, non-root)
├── docker-compose.yml         # PostgreSQL (mặc định) + App (profile: prod)
└── .env.example
```

---

## Yêu cầu môi trường

- **Node.js** `>= 24`
- **Yarn** `4.x` (qua Corepack: `corepack enable`)
- **Docker & Docker Compose** (để chạy PostgreSQL 17 hoặc đóng gói container)

---

## Biến môi trường

Sao chép `.env.example` thành `.env` và điền giá trị phù hợp:

| Biến | Bắt buộc | Mặc định | Mô tả |
| :--- | :---: | :---: | :--- |
| `NODE_ENV` | Có | — | `development`, `production`, hoặc `test` |
| `PORT` | Có | — | Cổng lắng nghe HTTP (ví dụ `3000`) |
| `DB_HOST` | Có | — | Host PostgreSQL (`localhost` ở local, `postgres` trong Docker) |
| `DB_PORT` | Có | — | Cổng PostgreSQL (ví dụ `5432`) |
| `DB_USERNAME` | Có | — | Username PostgreSQL |
| `DB_PASSWORD` | Có | — | Mật khẩu PostgreSQL |
| `DB_DATABASE` | Có | — | Tên database |
| `DB_SYNCHRONIZE` | Có | — | Luôn đặt `false` khi dùng Migrations (`true` chỉ dùng dev nháp) |
| `JWT_ACCESS_SECRET` | Có | — | Chuỗi bí mật ký access token (tối thiểu 32 ký tự) |
| `JWT_ACCESS_EXPIRES_IN` | Có | — | Thời hạn access token (ví dụ `15m`, `1h`, `1d`) |
| `JWT_REFRESH_SECRET` | Có | — | Chuỗi bí mật ký refresh token (tối thiểu 32 ký tự, khác access secret) |
| `JWT_REFRESH_EXPIRES_IN` | Có | — | Thời hạn refresh token (ví dụ `7d`, `30d`) |
| `CORS_ORIGINS` | Không | `*` | Danh sách origin hợp lệ phân tách bởi dấu `,` (hoặc `*`) |
| `SWAGGER_ENABLED` | Không | `true` (dev) / `false` (prod) | Bật hoặc tắt Swagger UI tại `/api/docs` |
| `THROTTLE_TTL_MS` | Không | `60000` | Cửa sổ thời gian rate limit toàn cục (ms) |
| `THROTTLE_LIMIT` | Không | `100` | Số request tối đa trong cửa sổ toàn cục |
| `TRUST_PROXY` | Không | `false` | Cấu hình Express `trust proxy` (`false`, `true`, hoặc số hop như `1` khi đứng sau Nginx/Cloudflare/ALB) |

---

## Hướng dẫn chạy Local

### 1. Cài đặt dependency & chuẩn bị `.env`
```bash
cp .env.example .env
yarn install
```

### 2. Khởi chạy PostgreSQL 17 bằng Docker
```bash
docker compose up -d
```

### 3. Chạy Migrations
```bash
yarn migration:run
```
Migration tự động tạo bảng `users`, `refresh_tokens`, `roles`, `permissions`, `role_permissions`, `user_roles` cùng 9 quyền hệ thống và 2 vai trò mặc định (`admin`, `user`).

### 4. Chạy server ở chế độ development
```bash
yarn start:dev
```
- API base URL: `http://localhost:3000/api/v1`
- Health check: `http://localhost:3000/api/v1/public/health`
- Swagger UI: `http://localhost:3000/api/docs`

### 5. Tạo tài khoản đầu tiên & gán quyền `admin`
1. Gọi `POST /api/v1/auth/register` để tạo tài khoản mới (mặc định nhận vai trò `user`).
2. Nếu cần cấp quyền `admin` cho tài khoản vừa tạo, chạy SQL trên PostgreSQL (thay `<EMAIL>` bằng email của bạn):
```bash
docker exec -i nest_base_postgres psql -U "$DB_USERNAME" -d "$DB_DATABASE" <<'SQL'
INSERT INTO user_roles ("userId", "roleId")
SELECT u.id, r.id
FROM users u
CROSS JOIN roles r
WHERE u.email = '<EMAIL>' AND r.code = 'admin'
ON CONFLICT DO NOTHING;
SQL
```

---

## Triển khai với Docker (Production)

### Build image độc lập
```bash
docker build -t nest-base:latest .
```

### Chạy trọn bộ PostgreSQL + App bằng Docker Compose
```bash
# Khởi chạy postgres + app (profile prod)
docker compose --profile prod up -d --build

# Chạy migration bên trong container app (không cần devDependencies)
docker compose --profile prod exec app node node_modules/typeorm/cli.js migration:run -d dist/database/data-source.js
```

---

## Danh sách API chính

### Auth dùng chung (`/api/v1/auth`)
| Method | Endpoint | Xác thực | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/auth/register` | Public | Đăng ký tài khoản mới (vai trò mặc định `user`, giới hạn 5 req/phút) |
| `POST` | `/api/v1/auth/login` | Public | Đăng nhập, trả `accessToken`, `refreshToken`, `user` (giới hạn 10 req/phút) |
| `POST` | `/api/v1/auth/refresh` | Public + Refresh Token | Làm mới cặp token có rotation & reuse detection (giới hạn 20 req/phút) |
| `POST` | `/api/v1/auth/logout` | Bearer JWT | Thu hồi refresh token hiện tại (`204 No Content`) |
| `POST` | `/api/v1/auth/logout-all` | Bearer JWT | Thu hồi toàn bộ refresh token đang hoạt động (`204 No Content`) |
| `PATCH` | `/api/v1/auth/change-password` | Bearer JWT | Đổi mật khẩu và thu hồi toàn bộ phiên cũ (`204 No Content`, giới hạn 5 req/phút) |
| `GET` | `/api/v1/auth/me` | Bearer JWT | Lấy thông tin người dùng, vai trò và quyền hiện tại |
| `PATCH` | `/api/v1/auth/me` | Bearer JWT | Cập nhật `name` và `description` cá nhân |

### Admin — Users (`/api/v1/admin/users`)
| Method | Endpoint | Permission yêu cầu | Mô tả |
| :--- | :--- | :---: | :--- |
| `POST` | `/api/v1/admin/users` | `users.create` | Tạo người dùng mới kèm `roleCodes` |
| `GET` | `/api/v1/admin/users` | `users.read` | Danh sách phân trang kèm lọc `search`, `isActive`, `role` |
| `GET` | `/api/v1/admin/users/:id` | `users.read` | Xem chi tiết người dùng |
| `PATCH` | `/api/v1/admin/users/:id` | `users.update` | Cập nhật thông tin/vai trò (đổi mật khẩu hoặc khóa sẽ tự revoke token) |
| `DELETE` | `/api/v1/admin/users/:id` | `users.delete` | Xóa người dùng (chặn tự xóa chính mình, `204 No Content`) |

### Admin — Roles & Permissions (`/api/v1/admin/roles`)
| Method | Endpoint | Permission yêu cầu | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/admin/roles/permissions` | `permissions.read` | Danh sách toàn bộ quyền hệ thống |
| `GET` | `/api/v1/admin/roles` | `roles.read` | Danh sách toàn bộ vai trò |
| `GET` | `/api/v1/admin/roles/:id` | `roles.read` | Chi tiết một vai trò |
| `POST` | `/api/v1/admin/roles` | `roles.create` | Tạo vai trò tùy chỉnh và gán danh sách quyền |
| `PATCH` | `/api/v1/admin/roles/:id` | `roles.update` | Cập nhật vai trò & quyền (bảo vệ quyền của role `admin`) |
| `DELETE` | `/api/v1/admin/roles/:id` | `roles.delete` | Xóa vai trò tùy chỉnh (chặn xóa system role, `204 No Content`) |

### Public (`/api/v1/public`)
| Method | Endpoint | Xác thực | Mô tả |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/public/health` | Public (`@SkipThrottle`, `@RawResponse`) | Kiểm tra trạng thái server, uptime và kết nối PostgreSQL |

---

## Định dạng Response & Error chuẩn

**Thành công (`200` / `201`):**
```json
{
  "success": true,
  "message": "Yêu cầu thành công",
  "data": {},
  "meta": {
    "page": 1,
    "pageSize": 10,
    "totalPages": 1,
    "total": 1
  }
}
```
*(Các endpoint `204 No Content` trả body rỗng hoàn toàn; `meta` chỉ xuất hiện ở API phân trang.)*

**Lỗi (`4xx` / `5xx`):**
```json
{
  "success": false,
  "statusCode": 403,
  "errorCode": "resource_forbidden",
  "message": "Bạn không có quyền thực hiện thao tác này",
  "timestamp": "2026-12-01T14:00:00.000Z"
}
```
*(Trường `details` chỉ hiển thị ở môi trường khác `production`; mọi response đều kèm header `X-Request-Id` để tra cứu log.)*

---

## Các lệnh hữu ích

```bash
# Phát triển & Build
yarn start:dev              # Chạy watch mode
yarn build                  # Build ESM ra dist/
yarn start:prod             # Chạy bản production từ dist/main

# Chất lượng mã nguồn
yarn lint                   # Chạy oxlint --type-aware
yarn format                 # Format code với Prettier
yarn tsc --noEmit           # Kiểm tra strict TypeScript

# Database Migrations
yarn migration:show         # Xem trạng thái các migration
yarn migration:run          # Build và chạy toàn bộ migration chưa thực thi
yarn migration:run:prod     # Chạy migration từ dist/ có sẵn (không cần nest build)
yarn migration:revert       # Hoàn tác migration gần nhất
yarn migration:generate src/database/migrations/<ten-migration>
yarn migration:create src/database/migrations/<ten-migration>
```

---

## Tài liệu tham khảo nội bộ

- Quy tắc coding bắt buộc: [AGENTS.md](./AGENTS.md)
- Theo dõi tiến độ các phase: [docs/auth/README.md](./docs/auth/README.md)
