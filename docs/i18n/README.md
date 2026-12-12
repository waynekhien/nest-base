# Tiến độ phát triển — `nest-base` (Module Đa ngôn ngữ / i18n)

File tổng dùng để theo dõi tiến độ triển khai module **Đa ngôn ngữ (`i18n`)** trên Backend `nest-base` (hỗ trợ **Tiếng Anh `en` — mặc định** và **Tiếng Việt `vi`**).

Quy ước trạng thái:
- `[x]` — Đã hoàn thành và kiểm chứng
- `[ ]` — Chưa thực hiện

Xem tài liệu kiến trúc tổng quan tại [overview.md](./overview.md).

---

## Tổng quan các Phase

- [x] [Phase 1 — Hạ tầng i18n Cốt lõi (`AppLocale`, `Accept-Language` Parser, `AsyncLocalStorage`, `I18nModule` & `I18nMiddleware`)](./phase-1.md)
- [x] [Phase 2 — Từ điển Dịch chuẩn Strict TypeScript (`en` / `vi`) & Chuyển đổi Constants sang Translation Keys](./phase-2.md)
- [x] [Phase 3 — Tích hợp i18n vào `ResponseInterceptor`, `AllExceptionFilter`, `ValidationPipe`, `Throttler`, Pipes & Services](./phase-3.md)
- [x] [Phase 4 — Tài liệu Swagger (`Accept-Language`), Kiểm chứng End-to-End & Hardening BE](./phase-4.md) *(hoàn tất phần BE; còn bước kiểm chứng tích hợp chéo với FE sau khi xong FE Phases 1–5)*

---

## Chi tiết nhanh theo từng Phase

### Phase 1 — Hạ tầng i18n Cốt lõi ([chi tiết](./phase-1.md))
- [x] Tạo `src/common/enum/locale.enum.ts` (`AppLocale.EN = 'en'`, `AppLocale.VI = 'vi'`)
- [x] Tạo `src/common/constant/i18n.constant.ts` (`DEFAULT_LOCALE = AppLocale.EN`, `SUPPORTED_LOCALES`, tên header chuẩn HTTP)
- [x] Tạo `src/common/util/parse-accept-language.util.ts` phân tích header `Accept-Language` chuẩn RFC 7231 (`q`-weight, khớp ngôn ngữ gốc `vi-VN` → `vi`, bỏ qua `q=0`, fallback `en`)
- [x] Tạo `src/common/i18n/i18n.context.ts` dùng `AsyncLocalStorage<AppLocale>` (`node:async_hooks`)
- [x] Tạo `src/common/i18n/i18n.type.ts`, `src/common/i18n/i18n.service.ts` và `@Global()` `src/common/i18n/i18n.module.ts`
- [x] Tạo `src/common/middleware/i18n.middleware.ts` gắn `request.locale`, set header `Content-Language` + `Vary: Accept-Language`, và mở rộng `RequestWithId`

### Phase 2 — Từ điển Dịch chuẩn Strict TypeScript & Translation Keys ([chi tiết](./phase-2.md))
- [x] Tạo `src/common/i18n/en.translation.ts` (nguồn chuẩn cho `TranslationKey`) và `src/common/i18n/vi.translation.ts` (`satisfies Record<TranslationKey, string>` bắt lỗi thiếu key lúc biên dịch)
- [x] Bao phủ đầy đủ toàn bộ thông điệp BE: `error.*` (21 mã lỗi), `response.*` (9 thông điệp thành công), `validation.*` (47 thông điệp validate gồm `nonWhitelistedProperty` & `phoneInvalid`), và `health.*` (2 thông điệp DB health) — tổng 79 keys
- [x] Chuyển `ERROR_RESPONSE` (`error-response.constant.ts`), `RESPONSE_MESSAGE` (`response.constant.ts`) và `VALIDATION_MESSAGE` (`validation-message.constant.ts`) sang sử dụng `TranslationKey` có kiểm kiểu nghiêm ngặt
- [x] Gộp `PHONE_INVALID_MESSAGE` từ `user.constant.ts` vào `VALIDATION_MESSAGE.PHONE_INVALID` và cập nhật các DTO liên quan
- [x] Siết kiểu `@ResponseMessage(messageKey: TranslationKey)` và mở rộng `ServerException` lưu `messageKey` + `messageParams`

### Phase 3 — Tích hợp vào Pipeline Request / Response / Exception / Validation ([chi tiết](./phase-3.md))
- [x] Đăng ký `I18nModule` và áp dụng `I18nMiddleware` cho `'{*path}'` trong `src/app.module.ts`
- [x] Cập nhật `ResponseInterceptor` tự động dịch `messageKey ?? DEFAULT_SUCCESS_MESSAGE_KEY` theo locale của request
- [x] Cập nhật `AllExceptionFilter` tự động dịch `ServerException`, `ThrottlerException` (`429`), NestJS default `404` (`Cannot ...`), `body-parser` `400` và lỗi hệ thống `500` (kèm fallback đọc trực tiếp `request.headers['accept-language']` và gắn header `Content-Language` / `Vary: Accept-Language` qua `applyLocaleResponseHeaders`)
- [x] Cập nhật `format-validation-errors.util.ts` và `ValidationPipe` trong `src/main.ts` dịch toàn bộ lỗi validate theo trường và thuộc tính `forbidNonWhitelisted`
- [x] Cập nhật `ParseUuidParamPipe`, `HealthService`, và `ThrottlerModule` dùng `TranslationKey` thay cho chuỗi cứng

### Phase 4 — Tài liệu Swagger, Kiểm chứng End-to-End & Hardening ([chi tiết](./phase-4.md))
- [x] Bổ sung mô tả và global header parameter `Accept-Language` (`en` / `vi`, mặc định `en`) trong tài liệu Swagger tại `src/main.ts`
- [x] Kiểm chứng tự động: `yarn lint` (`oxlint --type-aware`), `yarn tsc --noEmit`, `yarn build`
- [x] Kiểm thử HTTP end-to-end với `Accept-Language: en`, `Accept-Language: vi`, `Accept-Language: vi-VN,vi;q=0.9,en-US;q=0.8`, không gửi header, và header không hỗ trợ (`fr-FR`) trên tất cả nhóm lỗi (`400`, `401`, `403`, `404`, `422`, `429`, `500`) và response thành công (`200`, `204`)
- [ ] Xác minh phản hồi tương thích 100% với Frontend `react-project-base` khi đổi ngôn ngữ thời gian thực *(chờ hoàn tất FE Phases 1–5)*
