# `nest-base`

Backend starter template xây dựng trên **NestJS 12**, **TypeScript 6 (ESM)**, **PostgreSQL 17 + TypeORM Migrations**, tích hợp sẵn **JWT Auth (`HttpOnly Cookie` Refresh Token Rotation + CSRF Guard)**, **OAuth 2.0 (Google OIDC & GitHub + PKCE `S256` + One-Time Exchange Code)**, **RBAC động (`roles`/`permissions`)**, **Đa ngôn ngữ (`en`/`vi` qua `Accept-Language`)**, **Swagger** và **Docker**.

## Yêu cầu

- Node.js `>= 24`
- Yarn `4.x` (`corepack enable`)
- Docker & Docker Compose

## Chạy Local

```bash
cp .env.example .env
yarn install
docker compose up -d
yarn migration:run
yarn start:dev
```

- **API Base:** `http://localhost:3000/api/v1`
- **Health Check:** `http://localhost:3000/api/v1/public/health`
- **Swagger UI:** `http://localhost:3000/api/docs` *(mặc định bật ở `development`)*

> Cấu hình biến môi trường chi tiết xem trong [`.env.example`](./.env.example).

## Chạy với Docker (Production)

```bash
# Khởi chạy PostgreSQL + App
docker compose --profile prod up -d --build

# Chạy migration trong container app
docker compose --profile prod exec app npm run migration:run:prod
```

## Nhóm API chính

Xem đầy đủ schema và thử trực tiếp tại `/api/docs`:

- `/api/v1/auth/*` — Đăng ký, đăng nhập, refresh token, đăng xuất, đổi/thiết lập mật khẩu (`change-password`, `set-password`), xem/sửa hồ sơ (`me`)
- `/api/v1/auth/oauth/*` — Đăng nhập / đăng ký OAuth 2.0 (Google & GitHub), đổi One-Time Exchange Code, quản lý danh sách tài khoản liên kết (`providers`, `accounts`, `link`, `unlink`)
- `/api/v1/admin/users/*` — Quản lý người dùng (phân trang, lọc, gán vai trò)
- `/api/v1/admin/roles/*` — Quản lý vai trò và danh sách quyền hệ thống
- `/api/v1/public/health` — Kiểm tra trạng thái server & database

## Cấu hình OAuth 2.0 (Google & GitHub)

OAuth 2.0 hoạt động theo cơ chế tùy chọn (*all-or-nothing* theo từng nhà cung cấp): có thể bỏ trống toàn bộ nếu chưa bật, chỉ bật Google, chỉ bật GitHub, hoặc bật cả hai trong `.env`:

```env
OAUTH_STATE_SECRET=<chuỗi-ngẫu-nhiên-tối-thiểu-32-ký-tự-khác-2-JWT-secrets>
OAUTH_FRONTEND_CALLBACK_URL=http://localhost:5173/auth/oauth/callback
OAUTH_STATE_COOKIE_NAME=oauth_state

GOOGLE_CLIENT_ID=<client-id-từ-google-cloud-console>
GOOGLE_CLIENT_SECRET=<client-secret-từ-google-cloud-console>
GOOGLE_CALLBACK_URL=http://localhost:5173/api/v1/auth/oauth/google/callback

GITHUB_CLIENT_ID=<client-id-từ-github-oauth-app>
GITHUB_CLIENT_SECRET=<client-secret-từ-github-oauth-app>
GITHUB_CALLBACK_URL=http://localhost:5173/api/v1/auth/oauth/github/callback
```

> Hướng dẫn chi tiết thiết lập xem tại [Google Cloud Console](./docs/auth/google/phase-5.md) và [GitHub OAuth App](./docs/auth/github/phase-4.md).

## Lệnh thường dùng

```bash
yarn start:dev                                      # Chạy watch mode
yarn build                                          # Build ra dist/
yarn lint                                           # Kiểm tra code với oxlint
yarn format                                         # Format code với Prettier
yarn migration:run                                  # Chạy migration mới
yarn migration:revert                               # Hoàn tác migration gần nhất
yarn migration:generate src/database/migrations/<tên>
```

## Tài liệu liên quan

- Quy tắc coding: [AGENTS.md](./AGENTS.md)
- Tiến độ module Auth: [docs/auth/README.md](./docs/auth/README.md) · [Google OAuth](./docs/auth/google/README.md) · [GitHub OAuth](./docs/auth/github/README.md)
- Tiến độ module Đa ngôn ngữ (`i18n`): [docs/i18n/README.md](./docs/i18n/README.md)
