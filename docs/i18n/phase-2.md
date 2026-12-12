# Phase 2 — Từ điển Dịch chuẩn Strict TypeScript (`en` / `vi`) & Chuyển đổi Constants sang Translation Keys

- **Trạng thái:** `[x]` Đã hoàn thành và kiểm chứng
- **Quay lại:** [File tổng tiến độ](./README.md) · [Tổng quan kiến trúc](./overview.md)

---

## 1. Mục tiêu

Xây dựng bộ từ điển song ngữ đầy đủ **Tiếng Anh (`en`)** và **Tiếng Việt (`vi`)** cho toàn bộ thông điệp trả về từ Backend, đồng thời chuyển toàn bộ hằng số thông điệp hiện tại (`ERROR_RESPONSE`, `RESPONSE_MESSAGE`, `VALIDATION_MESSAGE`, `PHONE_INVALID_MESSAGE`, `ServerException`, `@ResponseMessage`) sang dùng **`TranslationKey` có kiểm kiểu chặt** thay cho chuỗi tiếng Việt viết cứng.

---

## 2. Phạm vi bao phủ từ điển (Inventory đầy đủ)

| Nhóm key | Nguồn hiện tại | Số lượng | Ví dụ key |
| :--- | :--- | :---: | :--- |
| `error.*` | `src/common/constant/error-response.constant.ts` | 21 | `error.invalidCredentials`, `error.userDeactivated`, `error.csrfValidationFailed` |
| `response.*` | `src/common/constant/response.constant.ts` | 9 | `response.defaultSuccess`, `response.authLoginSuccess`, `response.userCreateSuccess` |
| `validation.*` | `src/common/constant/validation-message.constant.ts` + `user.constant.ts` | 47 | `validation.emailInvalid`, `validation.passwordStrength`, `validation.nonWhitelistedProperty` |
| `health.*` | `src/modules/health/health.service.ts` | 2 | `health.databaseNotInitialized`, `health.databaseHealthCheckFailed` |

> **Tổng cộng:** 79 translation keys được kiểm tra 100% song hành giữa `en.translation.ts` và `vi.translation.ts` bằng `satisfies Record<TranslationKey, string>`.

---

## 3. Checklist đầu việc chi tiết

- [x] **Tạo từ điển Tiếng Anh chuẩn (`src/common/i18n/en.translation.ts`)**
  - *Công việc:* Khai báo `EN_TRANSLATIONS` (dùng `as const`) bao phủ toàn bộ 4 nhóm `error.*`, `response.*`, `validation.*`, `health.*` với văn phong tự nhiên, chuẩn xác, giữ đúng ngữ nghĩa gốc và placeholder `{max}`, `{min}`, `{maxBytes}`, `{minYear}`, `{property}`.
  - *Tác dụng:* Làm nguồn chân lý (single source of truth) cho union type `TranslationKey`.

- [x] **Tạo từ điển Tiếng Việt chuẩn (`src/common/i18n/vi.translation.ts`)**
  - *Công việc:* Khai báo `VI_TRANSLATIONS` với ràng buộc `satisfies Record<TranslationKey, string>`, giữ nguyên chất lượng câu chữ tiếng Việt hiện tại của dự án.
  - *Tác dụng:* Đảm bảo biên dịch thất bại ngay nếu thiếu hoặc dư bất kỳ key nào giữa 2 ngôn ngữ.

- [x] **Chuyển `ERROR_RESPONSE` sang `messageKey` (`src/common/constant/error-response.constant.ts`)**
  - *Công việc:* Đổi `ErrorResponseDefinition` từ `message: string` sang `messageKey: TranslationKey`; cập nhật cả 21 mục trong `ERROR_RESPONSE`.
  - *Tác dụng:* Tách hoàn toàn định nghĩa lỗi khỏi chuỗi ngôn ngữ cố định.

- [x] **Nâng cấp `ServerException` (`src/common/exception/server.exception.ts`)**
  - *Công việc:* Lưu `public readonly messageKey: TranslationKey` và `public readonly messageParams?: TranslationParams`; bổ sung `messageKey?` và `messageParams?` vào `ServerExceptionOptions` để các điểm như `ParseUuidParamPipe` hay `HealthService` ghi đè thông điệp tường minh bằng key thay vì chuỗi cứng.
  - *Tác dụng:* Cho phép `AllExceptionFilter` dịch động thông điệp của mọi `ServerException` theo locale của request.

- [x] **Chuyển `RESPONSE_MESSAGE` & `@ResponseMessage` sang `TranslationKey`**
  - *Công việc:*
    - Cập nhật `src/common/constant/response.constant.ts`: đổi `DEFAULT_SUCCESS_MESSAGE` → `DEFAULT_SUCCESS_MESSAGE_KEY` và mọi giá trị trong `RESPONSE_MESSAGE` thành `TranslationKey`.
    - Cập nhật `src/common/decorator/response-message.decorator.ts`: nhận `messageKey: TranslationKey`.
  - *Tác dụng:* Toàn bộ controller hiện tại (`AuthController`, `UserController`, `RoleController`) tự động hưởng type-safe i18n mà không cần sửa từng route.

- [x] **Chuyển `VALIDATION_MESSAGE` & DTOs sang `TranslationKey`**
  - *Công việc:*
    - Cập nhật `src/common/constant/validation-message.constant.ts`: toàn bộ giá trị trong `VALIDATION_MESSAGE` là `TranslationKey`; bổ sung `VALIDATION_MESSAGE.PHONE_INVALID` và `VALIDATION_MESSAGE.NON_WHITELISTED_PROPERTY`; tạo bảng `VALIDATION_MESSAGE_PARAMS: Partial<Record<TranslationKey, TranslationParams>>` ánh xạ sẵn các tham số hằng số (`EMAIL_MAX_LENGTH`, `NAME_MAX_LENGTH`, `PASSWORD_MAX_LENGTH`, `PASSWORD_MIN_LENGTH`, `PASSWORD_MAX_BYTES`, `DATE_OF_BIRTH_MIN_YEAR`, `MIN_PAGE`, `MIN_PAGE_SIZE`, `MAX_PAGE_SIZE`, `ROLE_CODE_MAX_LENGTH`, `ROLE_NAME_MAX_LENGTH`, `DESCRIPTION_MAX_LENGTH`, `PHONE_MAX_LENGTH`).
    - Xóa `PHONE_INVALID_MESSAGE` thừa khỏi `src/common/constant/user.constant.ts` và cập nhật các DTO (`register.dto.ts`, `update-profile.dto.ts`, `create-user.dto.ts`; `update-user.dto.ts` kế thừa từ `PartialType(CreateUserDto)`) dùng `VALIDATION_MESSAGE.PHONE_INVALID`.
    - Kiểm tra `IsValidPassword` và `IsValidDateOfBirth` trả về `VALIDATION_MESSAGE.*` (nay là `TranslationKey`).
  - *Tác dụng:* Toàn bộ thông điệp validate DTO không còn viết cứng tiếng Việt và thống nhất tại 1 nơi duy nhất.

---

## 4. Danh sách file đã tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/common/i18n/en.translation.ts` | Từ điển Tiếng Anh (mặc định, 79 keys) |
| Mới | `src/common/i18n/vi.translation.ts` | Từ điển Tiếng Việt (`satisfies Record<TranslationKey, string>`) |
| Sửa | `src/common/i18n/i18n.type.ts` | Siết `TranslationKey = keyof typeof EN_TRANSLATIONS` và `TranslationDictionary` |
| Sửa | `src/common/i18n/i18n.service.ts` | Nối `EN_TRANSLATIONS` và `VI_TRANSLATIONS` vào `TRANSLATION_DICTIONARIES` |
| Sửa | `src/common/constant/error-response.constant.ts` | Chuyển `message` sang `messageKey: TranslationKey` |
| Sửa | `src/common/exception/server.exception.ts` | Lưu `messageKey` & `messageParams`, hỗ trợ override key qua options |
| Sửa | `src/common/constant/response.constant.ts` | Chuyển `DEFAULT_SUCCESS_MESSAGE_KEY` và `RESPONSE_MESSAGE` sang `TranslationKey` |
| Sửa | `src/common/decorator/response-message.decorator.ts` | Siết kiểu tham số thành `TranslationKey` |
| Sửa | `src/common/constant/validation-message.constant.ts` | Chuyển toàn bộ validation messages sang `TranslationKey` + bảng `VALIDATION_MESSAGE_PARAMS` |
| Sửa | `src/common/constant/user.constant.ts` | Gỡ bỏ `PHONE_INVALID_MESSAGE` sau khi gộp về `VALIDATION_MESSAGE.PHONE_INVALID` |
| Sửa | `src/modules/auth/dto/register.dto.ts` | Dùng `VALIDATION_MESSAGE.PHONE_INVALID` |
| Sửa | `src/modules/auth/dto/update-profile.dto.ts` | Dùng `VALIDATION_MESSAGE.PHONE_INVALID` |
| Sửa | `src/modules/user/dto/create-user.dto.ts` | Dùng `VALIDATION_MESSAGE.PHONE_INVALID` |
| Sửa | `src/common/dto/http-error-response.dto.ts` | Lấy `example` Swagger từ `EN_TRANSLATIONS[ERROR_RESPONSE.USER_NOT_FOUND.messageKey]` |
| Sửa | `src/common/dto/success-response.dto.ts` | Lấy `example` Swagger từ `EN_TRANSLATIONS[DEFAULT_SUCCESS_MESSAGE_KEY]` |
| Sửa | `src/common/pipe/parse-uuid-param.pipe.ts` | Dùng `messageKey: VALIDATION_MESSAGE.UUID_INVALID` |
| Sửa | `src/modules/health/health.service.ts` | Chuyển 2 thông điệp DB health sang `health.*` `messageKey` |
| Sửa | `src/app.module.ts`, `src/common/filter/all-exception.filter.ts`, `src/common/interceptor/response.interceptor.ts`, `src/common/util/format-validation-errors.util.ts` | Cầu nối tương thích kiểu sang `EN_TRANSLATIONS` / `TranslationKey` (sẽ nối dịch động theo `I18nService` ở Phase 3) |

---

## 5. Tiêu chí hoàn thành Phase 2

- [x] Toàn bộ key trong `EN_TRANSLATIONS` và `VI_TRANSLATIONS` khớp 1-1 (79 keys, cùng bộ placeholder, được TypeScript ép chặt).
- [x] Không còn chuỗi thông điệp người dùng viết cứng trong `src/common/constant/*`, `ParseUuidParamPipe`, `HealthService` hay DTOs.
- [x] `yarn lint`, `yarn tsc --noEmit`, `yarn build` và kiểm chứng runtime từ điển pass với 0 lỗi.
