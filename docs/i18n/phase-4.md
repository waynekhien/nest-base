# Phase 4 — Tài liệu Swagger (`Accept-Language`), Kiểm chứng End-to-End & Hardening BE

- **Trạng thái:** `[x]` Đã hoàn thành phần Backend & kiểm chứng E2E (còn bước kiểm chứng tích hợp chéo với FE sau khi hoàn tất FE Phases 1–5)
- **Quay lại:** [File tổng tiến độ](./README.md) · [Tổng quan kiến trúc](./overview.md)

---

## 1. Mục tiêu

Hoàn thiện trải nghiệm phát triển trên Swagger UI cho header `Accept-Language`, kiểm chứng toàn diện mọi kịch bản đa ngôn ngữ trên runtime thật và rà soát chất lượng mã nguồn trước khi hợp nhất nhánh `feat/i18n`.

---

## 2. Checklist đầu việc chi tiết

- [x] **Bổ sung hướng dẫn `Accept-Language` trong Swagger (`src/main.ts`)**
  - *Công việc:* Cập nhật mô tả Swagger `DocumentBuilder` nêu rõ quy ước đa ngôn ngữ (`Accept-Language: en | vi`, mặc định `en`, phản hồi kèm `Content-Language` & `Vary: Accept-Language`), đồng thời đăng ký `addGlobalParameters` cho header `Accept-Language` (`enum: ['en', 'vi']`, `default: 'en'`) và thêm hằng số `ACCEPT_LANGUAGE_HEADER_NAME` tại `src/common/constant/i18n.constant.ts`.
  - *Tác dụng:* Developer và QA có thể chọn trực tiếp ngôn ngữ `en` / `vi` ngay trên Swagger UI "Try it out" cho mọi endpoint.

- [x] **Rà soát toàn bộ codebase BE tìm chuỗi thông điệp sót**
  - *Công việc:* Đã quét toàn bộ `src/` (trừ comments, `env.validation.ts`, DB seed migration và mô tả Swagger) — xác nhận 0 thông điệp HTTP người dùng viết cứng nào còn nằm ngoài `src/common/i18n/en.translation.ts` và `vi.translation.ts`.
  - *Tác dụng:* Đảm bảo độ phủ i18n 100% trên toàn bộ API.

- [x] **Kiểm chứng tự động (Lint & Type-safe Build)**
  - *Lệnh chạy:*
    ```bash
    yarn lint
    yarn tsc --noEmit
    yarn build
    ```
  - *Kết quả:* `0 warnings, 0 errors` (121 files, 113 rules), `tsc --noEmit` và `nest build` pass sạch.

- [x] **Kiểm thử runtime HTTP End-to-End**
  - *Đã kiểm tra với cả 5 dạng header:* không gửi `Accept-Language`, `Accept-Language: en`, `Accept-Language: vi`, `Accept-Language: vi-VN,vi;q=0.9,en-US;q=0.8`, và `Accept-Language: fr-FR` (fallback về `en`):
    - [x] Swagger `/docs-json` chứa global header parameter `Accept-Language` (`enum: ['en', 'vi']`, `default: 'en'`).
    - [x] `GET /api/v1/public/health` (`200` `@RawResponse`) giữ nguyên raw JSON, đính kèm `Content-Language` & `Vary: Accept-Language`.
    - [x] `POST /api/v1/auth/login` thành công (`200`) & `GET /api/v1/auth/me` (`200`) → `message` đúng ngôn ngữ, có `Content-Language` & `Vary: Accept-Language`.
    - [x] `POST /api/v1/auth/login` sai mật khẩu (`401 invalid_credentials`), thiếu token (`401 unauthorized`), thiếu quyền (`403 resource_forbidden`), sai CSRF (`403 csrf_validation_failed`) → `message` đúng ngôn ngữ, `errorCode` giữ nguyên.
    - [x] `POST /api/v1/auth/register` payload sai + thuộc tính thừa (`422 request_payload_validation_error`) → cả `message` lẫn mọi dòng trong `details` đều đúng ngôn ngữ.
    - [x] `GET /api/v1/admin/users/not-a-uuid` (`400 bad_request`) → `ParseUuidParamPipe` trả đúng ngôn ngữ.
    - [x] `GET /api/v1/does-not-exist` (`404 resource_not_found`) → trả đúng ngôn ngữ.
    - [x] Vượt ngưỡng rate limit thực tế (`429 too_many_requests`, `THROTTLE_LIMIT=100`) → `ThrottlerException` trả đúng ngôn ngữ `en` & `vi`.
    - [x] Gửi JSON body lỗi cú pháp (`400`) trước route middleware → vẫn trả `Content-Language` & `Vary: Accept-Language` đúng theo `Accept-Language`.
    - [x] `POST /api/v1/auth/logout` (`204 No Content`) → body rỗng hoàn toàn, có `Content-Language`.

- [ ] **Kiểm chứng tích hợp End-to-End với Frontend (`react-project-base`)** *(chờ triển khai xong FE Phases 1–5 trên nhánh `feat/i18n`)*
  - *Công việc:* Chạy đồng thời BE + FE trên nhánh `feat/i18n`, đổi ngôn ngữ trên FE từ `EN` → `VI` và ngược lại, xác nhận mọi toast thành công/lỗi và lỗi validate server từ BE khớp ngay lập tức với ngôn ngữ đang chọn trên FE.

- [x] **Cập nhật trạng thái tài liệu**
  - *Công việc:* Đã đồng bộ trạng thái `[x]` toàn bộ đầu việc BE tại `docs/i18n/README.md` và `docs/i18n/phase-1..4.md`.

---

## 3. Danh sách file đã chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Sửa | `src/common/constant/i18n.constant.ts` | Gộp thành 1 hằng số `ACCEPT_LANGUAGE_HEADER_NAME` dùng chung cho Swagger & `Vary` |
| Sửa | `src/common/util/apply-locale-response-headers.util.ts` | Dùng trực tiếp `ACCEPT_LANGUAGE_HEADER_NAME` thay cho alias thừa |
| Sửa | `src/main.ts` | Cập nhật mô tả Swagger và đăng ký global header parameter `Accept-Language` (`en` / `vi`, mặc định `en`) |
| Sửa | `docs/i18n/README.md` & `docs/i18n/phase-4.md` | Đồng bộ trạng thái `[x]` và kết quả kiểm chứng thực tế |

---

## 4. Kết quả kiểm chứng

- [x] `yarn lint` (`oxlint --type-aware`): `0 warnings, 0 errors` (121 files)
- [x] `yarn tsc --noEmit` & `yarn build`: biên dịch TypeScript & build thành công
- [x] Đã kiểm thử toàn bộ kịch bản HTTP end-to-end với 2 ngôn ngữ `en` và `vi` (5 biến thể `Accept-Language`)
- [ ] Đã xác minh đồng bộ với Frontend `react-project-base` *(thực hiện sau khi hoàn tất FE Phases 1–5)*
