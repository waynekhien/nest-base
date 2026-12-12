# Phase 3 — Tích hợp i18n vào `ResponseInterceptor`, `AllExceptionFilter`, `ValidationPipe`, `Throttler`, Pipes & Services

- **Trạng thái:** `[x]` Đã hoàn thành và kiểm chứng
- **Quay lại:** [File tổng tiến độ](./README.md) · [Tổng quan kiến trúc](./overview.md)

---

## 1. Mục tiêu

Kết nối toàn bộ hạ tầng i18n (Phase 1) và bộ từ điển/keys (Phase 2) vào mọi mắt xích xử lý HTTP trong `nest-base` để 100% response thành công và response lỗi được dịch động theo `Accept-Language` của từng request.

---

## 2. Checklist đầu việc chi tiết

- [x] **Đăng ký `I18nModule` & `I18nMiddleware` trong `src/app.module.ts`**
  - *Công việc:*
    - Import `I18nModule` vào mảng `imports` của `AppModule`.
    - Áp dụng `I18nMiddleware` cho `'{*path}'` ngay sau `RequestIdMiddleware` trong `configure(consumer)`.
    - Trong `ThrottlerModule.forRootAsync`: gỡ bỏ chuỗi `errorMessage` cố định (để `AllExceptionFilter` dịch động theo `Accept-Language`).
  - *Tác dụng:* Mọi request qua NestJS đều có sẵn `request.locale`, `Content-Language`, `Vary: Accept-Language` và `AsyncLocalStorage` context.

- [x] **Tích hợp `I18nService` vào `ResponseInterceptor` (`src/common/interceptor/response.interceptor.ts`)**
  - *Công việc:* Inject `I18nService`; lấy `customMessageKey` từ metadata `RESPONSE_MESSAGE_KEY` (kiểu `TranslationKey | undefined`); xác định `locale = this.i18nService.resolveRequestLocale(request)` và gọi `this.i18nService.translate(customMessageKey ?? DEFAULT_SUCCESS_MESSAGE_KEY, locale)`.
  - *Tác dụng:* Tất cả API `200` / `201` tự động trả `message` theo đúng ngôn ngữ người dùng yêu cầu; giữ nguyên bỏ bọc JSON cho `204 No Content`.

- [x] **Tích hợp `I18nService` vào `AllExceptionFilter` (`src/common/filter/all-exception.filter.ts`)**
  - *Công việc:* Inject `I18nService`, lấy `locale = this.i18nService.resolveRequestLocale(request)` và dùng helper dùng chung `applyLocaleResponseHeaders` để gắn `Content-Language` + `Vary: Accept-Language` ngay cả khi lỗi xảy ra trước route middleware:
    - `ServerException`: dịch `exception.messageKey` với `exception.messageParams`.
    - `ThrottlerException` (`429`): trả về `ERROR_RESPONSE.TOO_MANY_REQUESTS` (`errorCode: 'too_many_requests'`, `message` đã dịch theo `locale`).
    - NestJS default `404` (`Cannot ...`): trả về `ERROR_RESPONSE.RESOURCE_NOT_FOUND` đã dịch theo `locale`.
    - Lỗi parse body từ `body-parser` (`400 Bad Request` do JSON sai cú pháp): trả về `ERROR_RESPONSE.BAD_REQUEST` đã dịch theo `locale` (ẩn `details` trên `production`).
    - Unknown error (`500`): trả về `ERROR_RESPONSE.INTERNAL_SERVER_ERROR` đã dịch theo `locale`.
    - Các `HttpException` khác theo mã chuẩn (`400`, `401`, `403`, `404`, `429`, `503`): dịch fallback qua `STANDARD_HTTP_ERROR_MAP`, không làm lộ thông tin nhạy cảm trên `production`.
  - *Tác dụng:* 100% mã lỗi 4xx/5xx trong hệ thống đều trả thông điệp đúng ngôn ngữ `en` / `vi` trong khi giữ nguyên `errorCode` và chính sách ẩn `details` trên `production`.

- [x] **Tích hợp dịch lỗi Validate vào `formatValidationErrors` & `ValidationPipe`**
  - *Công việc:*
    - Cập nhật `src/common/util/format-validation-errors.util.ts` nhận thêm `i18nService: I18nService` và `locale: AppLocale`:
      - Khi `constraintKey === ValidationTypes.WHITELIST` → dịch `VALIDATION_MESSAGE.NON_WHITELISTED_PROPERTY` với `{ property: propertyPath }`.
      - Khi `i18nService.isTranslationKey(message)` → dịch với `VALIDATION_MESSAGE_PARAMS[message]`.
      - Trường hợp khác → giữ nguyên `message` làm fallback.
    - Cập nhật `ValidationPipe` trong `src/main.ts`: lấy `i18nService = app.get(I18nService)` và truyền vào `formatValidationErrors(errors, i18nService, i18nService.getCurrentLocale())`.
  - *Tác dụng:* Mọi lỗi validate theo từng trường trong `details` (kể cả lỗi `forbidNonWhitelisted` và nested DTO) đều được dịch chuẩn xác theo ngôn ngữ request.

- [x] **Cập nhật `ParseUuidParamPipe` & `HealthService`**
  - *Công việc:*
    - `src/common/pipe/parse-uuid-param.pipe.ts`: dùng `ServerException.fromErrorResponse(ERROR_RESPONSE.BAD_REQUEST, { messageKey: VALIDATION_MESSAGE.UUID_INVALID })` (đã chuyển ở Phase 2, nay được `AllExceptionFilter` dịch động).
    - `src/modules/health/health.service.ts`: dùng `messageKey: 'health.databaseNotInitialized'` và `'health.databaseHealthCheckFailed'` (đã chuyển ở Phase 2, nay được `AllExceptionFilter` dịch động).
  - *Tác dụng:* Loại bỏ hoàn toàn các điểm còn sót chuỗi thông điệp cứng ở tầng pipe và service.

---

## 3. Danh sách file đã tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/common/util/apply-locale-response-headers.util.ts` | Helper dùng chung gắn `Content-Language` và `Vary: Accept-Language` (tránh lặp logic giữa middleware & exception filter) |
| Sửa | `src/common/middleware/i18n.middleware.ts` | Dùng lại `applyLocaleResponseHeaders` |
| Sửa | `src/app.module.ts` | Import `I18nModule`, gắn `I18nMiddleware` cho `'{*path}'`, gỡ `errorMessage` cứng khỏi `ThrottlerModule` |
| Sửa | `src/main.ts` | Truyền `I18nService` vào `ValidationPipe.exceptionFactory` |
| Sửa | `src/common/interceptor/response.interceptor.ts` | Dịch `@ResponseMessage` và `DEFAULT_SUCCESS_MESSAGE_KEY` theo locale |
| Sửa | `src/common/filter/all-exception.filter.ts` | Dịch `ServerException`, `ThrottlerException`, `body-parser` `400`, default `404`, standard `HttpException` và `500` theo locale, gắn header ngôn ngữ |
| Sửa | `src/common/util/format-validation-errors.util.ts` | Dịch constraint keys & `WHITELIST` errors theo locale và `VALIDATION_MESSAGE_PARAMS` |

---

## 4. Tiêu chí hoàn thành Phase 3

- [x] Mọi response thành công (`200`, `201`, `204`), validation (`422`), pipe (`400`), rate limit (`429`), body-parser (`400`), `404` và `500` đều trả đúng thông điệp Tiếng Anh (mặc định) và Tiếng Việt (khi gửi `Accept-Language: vi`).
- [x] Mọi response đều đính kèm header `Content-Language` và `Vary: Accept-Language`.
- [x] `yarn lint` (`oxlint --type-aware`), `yarn tsc --noEmit`, `yarn build` và kiểm thử HTTP pipeline (9/9 kịch bản) pass với 0 lỗi.
