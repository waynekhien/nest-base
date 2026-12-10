# `nest-base`

Backend starter template xây dựng trên **NestJS 12**, **TypeScript 6 (ESM)**, **PostgreSQL 17 + TypeORM Migrations**, tích hợp sẵn **JWT Auth (`HttpOnly Cookie` Refresh Token Rotation + CSRF Guard)**, **RBAC động (`roles`/`permissions`)**, **Swagger** và **Docker**.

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

- `/api/v1/auth/*` — Đăng ký, đăng nhập, refresh token, đăng xuất, đổi mật khẩu, xem/sửa hồ sơ (`me`)
- `/api/v1/admin/users/*` — Quản lý người dùng (phân trang, lọc, gán vai trò)
- `/api/v1/admin/roles/*` — Quản lý vai trò và danh sách quyền hệ thống
- `/api/v1/public/health` — Kiểm tra trạng thái server & database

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
- Tiến độ module Auth: [docs/auth/README.md](./docs/auth/README.md)
