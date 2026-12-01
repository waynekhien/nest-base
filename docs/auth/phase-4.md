# Phase 4 — Deployment Docker & Tài liệu hóa

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Đóng gói ứng dụng sẵn sàng triển khai qua Docker container gọn nhẹ/an toàn và cập nhật `README.md` gốc để thành viên mới có thể clone, chạy local, chạy migration và nắm kiến trúc repo trong vài phút.

---

## 2. Checklist đầu việc

### 2.1. Docker Production
- [x] Tạo `.dockerignore` loại trừ `node_modules`, `dist`, `.git`, `.env`, `docs`, `test`, log và file tạm.
- [x] Tạo multi-stage `Dockerfile` (`node:24-alpine`, Corepack Yarn `4.15.0`, stage `builder` + stage `prod-deps` chỉ cài runtime dependencies → stage `runner` chạy non-root `USER node`, tích hợp `HEALTHCHECK` gọi `/api/v1/public/health`).
- [x] Cập nhật `docker-compose.yml` giữ service `postgres` mặc định cho local dev và bổ sung service `app` dưới `profiles: ['prod']` phụ thuộc healthcheck của `postgres`.
- [x] Thêm script `migration:run:prod` trong `package.json` hỗ trợ chạy migration trực tiếp từ bản build `dist/`.

### 2.2. Tài liệu hóa dự án
- [x] Viết lại `README.md` ở root thay cho template NestJS CLI mặc định, gồm đầy đủ:
  - Tổng quan stack, tính năng & cấu trúc thư mục (liên kết quy tắc trong `AGENTS.md`).
  - Bảng mô tả đầy đủ các biến môi trường khớp `.env.example` và `src/config/env.validation.ts`.
  - Hướng dẫn setup local (PostgreSQL Docker, `.env`, `yarn migration:run`, `yarn start:dev`, tạo user đầu tiên & gán `admin`) và triển khai Docker (`--profile prod`).
  - Danh sách toàn bộ API (`/api/v1/auth/*`, `/api/v1/admin/*`, `/api/v1/public/*`), định dạng response/error chuẩn và các lệnh CLI hữu ích.

---

## 3. Kết quả kiểm chứng

- [x] `docker compose --profile prod config` hợp lệ.
- [x] `docker build` build multi-stage image thành công (`prod-deps` rút gọn chỉ còn 186 runtime packages).
- [x] Container khởi chạy với non-root user (`uid=1000(node)`), kết nối PostgreSQL thành công, chạy được `typeorm migration:show` ngay trong image production, phản hồi `200 OK` tại `GET /api/v1/public/health` (`environment: "production"`, `database: "up"`) và tự ẩn `/api/docs` (`404`).
- [x] Toàn bộ hướng dẫn và lệnh trong `README.md` khớp chính xác với `package.json`, `.env.example` và cấu trúc thư mục thực tế.
