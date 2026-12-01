# Phase 4 — Deployment Docker & Tài liệu hóa

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Đóng gói ứng dụng sẵn sàng triển khai qua Docker container gọn nhẹ/an toàn và cập nhật `README.md` gốc để thành viên mới có thể clone, chạy local, chạy migration và nắm kiến trúc repo trong vài phút.

---

## 2. Checklist đầu việc dự kiến

### 2.1. Docker Production
- [ ] Tạo `.dockerignore` loại trừ `node_modules`, `dist`, `.git`, `.env`, log và file tạm.
- [ ] Tạo multi-stage `Dockerfile` (Node 24 Alpine, Corepack/Yarn 4, stage build → stage production gọn nhẹ, chạy bằng non-root user với `node dist/main.js`).
- [ ] Cập nhật `docker-compose.yml` giữ service `postgres` mặc định cho local dev và bổ sung service `app` (ví dụ dưới profile `prod`) phụ thuộc healthcheck của `postgres`.

### 2.2. Tài liệu hóa dự án
- [ ] Viết lại `README.md` ở root (thay template NestJS CLI mặc định) gồm các mục:
  - Tổng quan stack & kiến trúc thư mục (liên kết quy tắc trong `AGENTS.md`).
  - Hướng dẫn setup local (PostgreSQL Docker, `.env`, `yarn migration:run`, `yarn start:dev`).
  - Bảng mô tả đầy đủ các biến môi trường.
  - Tổng quan luồng Auth (JWT access/refresh rotation, reuse detection, RBAC) và format response/error chuẩn.
  - Danh sách lệnh hữu ích (`build`, `lint`, `format`, `migration:*`).

---

## 3. Tiêu chí kiểm chứng (Verification)

- [ ] `docker build` build image thành công không lỗi.
- [ ] Container khởi chạy kết nối PostgreSQL, chạy được migration và phản hồi `200 OK` tại `GET /api/v1/public/health`.
- [ ] Toàn bộ hướng dẫn và lệnh trong `README.md` khớp chính xác với `package.json`, `.env.example` và cấu trúc thư mục thực tế.
