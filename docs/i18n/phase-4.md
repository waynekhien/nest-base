# Phase 4 — Tài liệu Swagger (`Accept-Language`), Kiểm chứng End-to-End & Hardening BE

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ](./README.md) · [Tổng quan kiến trúc](./overview.md)

---

## 1. Mục tiêu

Hoàn thiện trải nghiệm phát triển trên Swagger UI cho header `Accept-Language`, kiểm chứng toàn diện mọi kịch bản đa ngôn ngữ trên runtime thật và rà soát chất lượng mã nguồn trước khi hợp nhất nhánh `feat/i18n`.

---

## 2. Checklist đầu việc chi tiết

- [ ] **Bổ sung hướng dẫn `Accept-Language` trong Swagger (`src/main.ts`)**
  - *Công việc:* Cập nhật mô tả Swagger `DocumentBuilder` nêu rõ quy ước đa ngôn ngữ (`Accept-Language: en | vi`, mặc định `en`) và xem xét đồng bộ ngôn ngữ mô tả Swagger theo thống nhất với người dùng.
  - *Tác dụng:* Developer và QA dễ dàng nắm được cách test đa ngôn ngữ trực tiếp qua Swagger UI / Postman / curl.

- [ ] **Rà soát toàn bộ codebase BE tìm chuỗi thông điệp sót**
  - *Công việc:* Quét toàn bộ `src/` (trừ comments và Swagger descriptions nếu giữ nguyên) đảm bảo không còn thông điệp HTTP trả về viết cứng tiếng Việt/tiếng Anh bên ngoài `src/common/i18n/*.translation.ts`.
  - *Tác dụng:* Đảm bảo độ phủ i18n 100% trên toàn bộ API.

- [ ] **Kiểm chứng tự động (Lint & Type-safe Build)**
  - *Lệnh chạy:*
    ```bash
    yarn lint
    yarn build
    ```
  - *Yêu cầu:* `0 warnings, 0 errors`, không tồn tại bất kỳ `any` hay `try/catch` nuốt lỗi nào.

- [ ] **Kiểm thử runtime HTTP End-to-End**
  - *Kịch bản bắt buộc kiểm tra với cả 4 dạng header:* không gửi `Accept-Language`, `Accept-Language: en`, `Accept-Language: vi`, `Accept-Language: vi-VN,vi;q=0.9,en-US;q=0.8`, và `Accept-Language: fr-FR` (fallback về `en`):
    - [ ] `POST /api/v1/auth/login` thành công (`200`) → `message` đúng ngôn ngữ, có `Content-Language` & `Vary: Accept-Language`.
    - [ ] `POST /api/v1/auth/login` sai mật khẩu (`401 invalid_credentials`) → `message` đúng ngôn ngữ, `errorCode` giữ nguyên `'invalid_credentials'`.
    - [ ] `POST /api/v1/auth/register` payload sai + thuộc tính thừa (`422 request_payload_validation_error`) → cả `message` lẫn mọi dòng trong `details` đều đúng ngôn ngữ.
    - [ ] `GET /api/v1/admin/users/not-a-uuid` (`400 bad_request`) → `ParseUuidParamPipe` trả đúng ngôn ngữ.
    - [ ] `GET /api/v1/does-not-exist` (`404 resource_not_found`) → trả đúng ngôn ngữ.
    - [ ] Vượt ngưỡng rate limit (`429 too_many_requests`) → `ThrottlerException` trả đúng ngôn ngữ.
    - [ ] Gửi JSON body lỗi cú pháp (`400`) trước route middleware → vẫn trả `Content-Language` đúng theo `Accept-Language`.
    - [ ] `POST /api/v1/auth/logout` (`204 No Content`) → body vẫn rỗng hoàn toàn.

- [ ] **Kiểm chứng tích hợp End-to-End với Frontend (`react-project-base`)**
  - *Công việc:* Chạy đồng thời BE + FE trên nhánh `feat/i18n`, đổi ngôn ngữ trên FE từ `EN` → `VI` và ngược lại, xác nhận mọi toast thành công/lỗi và lỗi validate server từ BE khớp ngay lập tức với ngôn ngữ đang chọn trên FE.

- [ ] **Cập nhật trạng thái tài liệu**
  - *Công việc:* Đánh dấu `[x]` toàn bộ đầu việc đã hoàn thành tại `docs/i18n/README.md` và `docs/i18n/phase-1..4.md`.

---

## 3. Danh sách file dự kiến chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Sửa | `src/main.ts` | Cập nhật mô tả Swagger hỗ trợ `Accept-Language` |
| Sửa | `docs/i18n/README.md` & `docs/i18n/phase-*.md` | Đồng bộ trạng thái `[x]` và kết quả kiểm chứng thực tế |

---

## 4. Kết quả kiểm chứng

- [ ] `yarn lint` (`oxlint --type-aware`): `0 warnings, 0 errors`
- [ ] `yarn build`: biên dịch TypeScript & build thành công
- [ ] Đã kiểm thử toàn bộ kịch bản HTTP end-to-end với 2 ngôn ngữ `en` và `vi`
- [ ] Đã xác minh đồng bộ với Frontend `react-project-base`
