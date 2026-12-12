# Phase 3 — Tích hợp i18n vào `ResponseInterceptor`, `AllExceptionFilter`, `ValidationPipe`, `Throttler`, Pipes & Services

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ](./README.md) · [Tổng quan kiến trúc](./overview.md)

---

## 1. Mục tiêu

Kết nối toàn bộ hạ tầng i18n (Phase 1) và bộ từ điển/keys (Phase 2) vào mọi mắt xích xử lý HTTP trong `nest-base` để 100% response thành công và response lỗi được dịch động theo `Accept-Language` của từng request.

---

## 2. Checklist đầu việc chi tiết

- [ ] **Đăng ký `I18nModule` & `I18nMiddleware` trong `src/app.module.ts`**
  - *Công việc:*
    - Import `I18nModule` vào mảng `imports` của `AppModule`.
    - Áp dụng `I18nMiddleware` cho `'{*path}'` ngay sau `RequestIdMiddleware` trong `configure(consumer)`.
    - Trong `ThrottlerModule.forRootAsync`: gỡ bỏ chuỗi `errorMessage` cố định (để `AllExceptionFilter` dịch động theo `Accept-Language`).
  - *Tác dụng:* Mọi request qua NestJS đều có sẵn `request.locale`, `Content-Language`, `Vary: Accept-Language` và `AsyncLocalStorage` context.

- [ ] **Tích hợp `I18nService` vào `ResponseInterceptor` (`src/common/interceptor/response.interceptor.ts`)**
  - *Công việc:* Inject `I18nService`; lấy `customMessageKey` từ metadata `RESPONSE_MESSAGE_KEY` (kiểu `TranslationKey | undefined`); xác định `locale = this.i18nService.resolveRequestLocale(request)` và gọi `this.i18nService.translate(customMessageKey ?? DEFAULT_SUCCESS_MESSAGE_KEY, locale)`.
  - *Tác dụng:* Tất cả API `200` / `201` tự động trả `message` theo đúng ngôn ngữ người dùng yêu cầu; giữ nguyên bỏ bọc JSON cho `204 No Content`.

- [ ] **Tích hợp `I18nService` vào `AllExceptionFilter` (`src/common/filter/all-exception.filter.ts`)**
  - *Công việc:* Inject `I18nService`, lấy `locale = this.i18nService.resolveRequestLocale(request)` và đảm bảo header `Content-Language` + `Vary: Accept-Language` được gắn ngay cả khi lỗi xảy ra trước route middleware:
    - `ServerException`: dịch `exception.messageKey` với `exception.messageParams`.
    - `ThrottlerException` (`429`): trả về `ERROR_RESPONSE.TOO_MANY_REQUESTS` (`errorCode: 'too_many_requests'`, `message` đã dịch theo `locale`).
    - NestJS default `404` (`Cannot ...`): trả về `ERROR_RESPONSE.RESOURCE_NOT_FOUND` đã dịch theo `locale`.
    - Unknown error (`500`): trả về `ERROR_RESPONSE.INTERNAL_SERVER_ERROR` đã dịch theo `locale`.
    - Các `HttpException` khác (vd: `400 Bad Request` do JSON body sai cú pháp): dịch fallback hợp lý nếu là lỗi chuẩn, không làm lộ thông tin nhạy cảm.
  - *Tác dụng:* 100% mã lỗi 4xx/5xx trong hệ thống đều trả thông điệp đúng ngôn ngữ `en` / `vi` trong khi giữ nguyên `errorCode` và chính sách ẩn `details` trên `production`.

- [ ] **Tích hợp dịch lỗi Validate vào `formatValidationErrors` & `ValidationPipe`**
  - *Công việc:*
    - Cập nhật `src/common/util/format-validation-errors.util.ts` nhận thêm `i18nService: I18nService` và `locale: AppLocale`:
      - Khi `constraintKey === ValidationTypes.WHITELIST` → dịch `VALIDATION_MESSAGE.NON_WHITELISTED_PROPERTY` với `{ property: propertyPath }`.
      - Khi `i18nService.isTranslationKey(message)` → dịch với `VALIDATION_MESSAGE_PARAMS[message]`.
      - Trường hợp khác → giữ nguyên `message` làm fallback.
    - Cập nhật `ValidationPipe` trong `src/main.ts`: lấy `i18nService = app.get(I18nService)` và truyền vào `formatValidationErrors(errors, i18nService, i18nService.getCurrentLocale())`.
  - *Tác dụng:* Mọi lỗi validate theo từng trường trong `details` (kể cả lỗi `forbidNonWhitelisted` và nested DTO) đều được dịch chuẩn xác theo ngôn ngữ request.

- [ ] **Cập nhật `ParseUuidParamPipe` & `HealthService`**
  - *Công việc:*
    - `src/common/pipe/parse-uuid-param.pipe.ts`: dùng `ServerException.fromErrorResponse(ERROR_RESPONSE.BAD_REQUEST, { messageKey: VALIDATION_MESSAGE.UUID_INVALID })`.
    - `src/modules/health/health.service.ts`: thay 2 chuỗi cứng bằng `messageKey: 'health.databaseNotInitialized'` và `'health.databaseHealthCheckFailed'`.
  - *Tác dụng:* Loại bỏ hoàn toàn các điểm còn sót chuỗi thông điệp cứng ở tầng pipe và service.

---

## 4. Danh sách file dự kiến chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Sửa | `src/app.module.ts` | Import `I18nModule`, gắn `I18nMiddleware` cho `'{*path}'`, gỡ `errorMessage` cứng khỏi `ThrottlerModule` |
| Sửa | `src/main.ts` | Truyền `I18nService` vào `ValidationPipe.exceptionFactory` |
| Sửa | `src/common/interceptor/response.interceptor.ts` | Dịch `@ResponseMessage` và `DEFAULT_SUCCESS_MESSAGE_KEY` theo locale |
| Sửa | `src/common/filter/all-exception.filter.ts` | Dịch `ServerException`, `ThrottlerException`, default `404` và `500` theo locale |
| Sửa | `src/common/util/format-validation-errors.util.ts` | Dịch constraint keys & `WHITELIST` errors theo locale và `VALIDATION_MESSAGE_PARAMS` |
| Sửa | `src/common/pipe/parse-uuid-param.pipe.ts` | Dùng `messageKey: VALIDATION_MESSAGE.UUID_INVALID` |
| Sửa | `src/modules/health/health.service.ts` | Dùng `messageKey` từ nhóm `health.*` |

---

## 5. Tiêu chí hoàn thành Phase 3

- [ ] Mọi endpoint Auth, User, Role, Health đều trả về đúng thông điệp Tiếng Anh (mặc định) và Tiếng Việt (khi gửi `Accept-Language: vi`).
- [ ] Mọi response đều đính kèm header `Content-Language` và `Vary: Accept-Language`.
- [ ] `yarn lint` (`oxlint --type-aware`) và `yarn build` pass với 0 lỗi.
