# Tài liệu Tổng quan — Module Đa ngôn ngữ (`i18n`) (BE)

Tài liệu đặc tả kiến trúc đa ngôn ngữ (`i18n`) cho dự án Backend **`nest-base`** (NestJS 12, ESM `nodenext`, TypeScript 6), hỗ trợ **Tiếng Anh (`en` — mặc định)** và **Tiếng Việt (`vi`)** qua chuẩn HTTP `Accept-Language`.

---

## 1. Mục tiêu & Quyết định kiến trúc

### 1.1 Ngôn ngữ hỗ trợ & Quy tắc đàm phán (Content Negotiation)
- **Ngôn ngữ hỗ trợ:** `en` (English — **mặc định**) và `vi` (Tiếng Việt).
- **Cơ chế nhận diện:** Đọc HTTP Request Header `Accept-Language` (stateless — không lưu DB, hoạt động đồng nhất cho cả endpoint public như `/auth/login`, `/auth/register`, `/public/health` lẫn các endpoint yêu cầu xác thực).
- **Quy tắc phân tích `Accept-Language` (chuẩn RFC 7231):**
  1. Tách danh sách ngôn ngữ theo dấu phẩy `,` và đọc trọng số `q` (mặc định `q = 1.0`, bỏ qua phần tử có `q = 0`).
  2. Sắp xếp giảm dần theo `q` (giữ nguyên thứ tự gốc khi `q` bằng nhau).
  3. Chuẩn hóa từng tag về mã ngôn ngữ gốc viết thường (ví dụ `vi-VN` → `vi`, `en-US` → `en`).
  4. Chọn ngôn ngữ đầu tiên nằm trong `SUPPORTED_LOCALES`; nếu không có hoặc thiếu header thì fallback về `DEFAULT_LOCALE` (`en`).
- **Response Headers chuẩn HTTP:**
  - `Content-Language: en | vi` — cho client/debugger biết chính xác ngôn ngữ BE đã dùng để sinh thông điệp.
  - `Vary: Accept-Language` — báo cho proxy/CDN không trả nhầm response đã cache của ngôn ngữ này cho client yêu cầu ngôn ngữ khác.

### 1.2 Tại sao xây dựng `I18nModule` nội bộ thay vì dùng `nestjs-i18n`?
- **Zero runtime dependency & 100% Native ESM (`nodenext`):** `nest-base` chạy NestJS 12 + TypeScript 6 + `"type": "module"`, không bật `resolveJsonModule` và không cần copy file JSON qua `nest-cli.json` assets.
- **Type-safety tuyệt đối lúc biên dịch (Compile-time):** Từ điển là TypeScript objects với `VI_TRANSLATIONS satisfies Record<TranslationKey, string>`. Thiếu 1 key ở `vi` hoặc gõ sai key ở DTO/Service/Controller sẽ báo lỗi ngay ở `tsc` và `oxlint --type-aware`, tuyệt đối không có `any`.
- **Không xung đột pipeline sẵn có:** Tích hợp trực tiếp và tự nhiên với `ServerException`, `AllExceptionFilter`, `ResponseInterceptor`, `ValidationPipe` (`formatValidationErrors`) và `ThrottlerGuard` của dự án.
- **Hiệu năng tối đa:** Tra cứu O(1) trực tiếp trong bộ nhớ RAM (không I/O đĩa khi chạy), giữ ngữ cảnh request sạch sẽ qua `AsyncLocalStorage` tích hợp sẵn của Node.js (`node:async_hooks`).

---

## 2. Luồng xử lý Request & Dịch thông điệp

```mermaid
sequenceDiagram
  autonumber
  participant FE as Frontend (Axios)
  participant MW as I18nMiddleware
  participant ALS as AsyncLocalStorage
  participant Pipe as ValidationPipe / ParseUuidParamPipe
  participant Ctrl as Controller / Service
  participant Res as ResponseInterceptor
  participant Filter as AllExceptionFilter
  participant I18n as I18nService (en / vi)

  FE->>MW: HTTP Request (Accept-Language: vi-VN,vi;q=0.9,en;q=0.8)
  MW->>MW: parseAcceptLanguage() -> AppLocale.VI
  MW->>MW: Set request.locale = 'vi'<br/>Set Content-Language: vi, Vary: Accept-Language
  MW->>ALS: runWithLocale('vi', next)

  alt Validation thất bại (422) hoặc lỗi nghiệp vụ (4xx/5xx)
    ALS->>Pipe: Validate DTO / Param
    Pipe->>I18n: formatValidationErrors(errors, i18nService, locale)
    Pipe-->>Filter: throw ServerException(messageKey, { details })
    Filter->>I18n: resolveRequestLocale(request) & translate(messageKey)
    Filter-->>FE: Localized HttpErrorResponseDto (Content-Language: vi)
  else Request hợp lệ (200 / 201)
    ALS->>Ctrl: Xử lý nghiệp vụ
    Ctrl-->>Res: Trả về data (+ metadata @ResponseMessage(key))
    Res->>I18n: translate(messageKey ?? defaultKey, locale)
    Res-->>FE: Localized SuccessResponseDto (Content-Language: vi)
  end
```

### Xử lý tình huống biên (Edge Cases)
1. **Lỗi xảy ra trước Route Middleware (vd: JSON body hỏng → `400 Bad Request` từ `express.json()`):**
   - `I18nService.resolveRequestLocale(request)` ưu tiên đọc `request.locale`, sau đó `AsyncLocalStorage`, và cuối cùng parse trực tiếp `request.headers['accept-language']` → đảm bảo mọi lỗi vẫn trả đúng ngôn ngữ kể cả khi `I18nMiddleware` chưa kịp chạy.
2. **Lỗi Rate Limiting (`429 Too Many Requests` từ `ThrottlerGuard`):**
   - `ThrottlerGuard` ném `ThrottlerException` thay vì `ServerException`. `AllExceptionFilter` bắt riêng `ThrottlerException` để ánh xạ sang `ERROR_RESPONSE.TOO_MANY_REQUESTS` và dịch động theo `locale` của request.
3. **Route không tồn tại (`404 Cannot GET ...`):**
   - `AllExceptionFilter` chuyển đổi sang `ERROR_RESPONSE.RESOURCE_NOT_FOUND` và dịch theo `locale` của request.
4. **HTTP `204 No Content` (`logout`, `logout-all`, `change-password`, `DELETE`):**
   - Vẫn gắn `Content-Language` và `Vary: Accept-Language`, giữ nguyên body rỗng hoàn toàn.
5. **Tương thích hợp đồng JSON hiện tại:**
   - Cấu trúc `SuccessResponseDto` và `HttpErrorResponseDto` **không thay đổi bất kỳ field nào** (`success`, `message`, `data`, `meta`, `statusCode`, `errorCode`, `details`, `timestamp`). Mã `errorCode` (`ServerExceptionType`) luôn là hằng số machine-readable không dịch để FE rẽ nhánh logic ổn định.

---

## 3. Cấu trúc thư mục & Định vị file (`AGENTS.md` Rule 5)

```text
src/common/
├── constant/
│   ├── i18n.constant.ts                  # [NEW] DEFAULT_LOCALE, SUPPORTED_LOCALES, HTTP headers
│   ├── error-response.constant.ts        # [MOD] message -> messageKey: TranslationKey
│   ├── response.constant.ts              # [MOD] chuỗi cứng -> TranslationKey
│   ├── validation-message.constant.ts    # [MOD] chuỗi cứng -> TranslationKey + VALIDATION_MESSAGE_PARAMS
│   └── user.constant.ts                  # [MOD] chuyển PHONE_INVALID_MESSAGE sang validation-message
├── decorator/
│   ├── response-message.decorator.ts     # [MOD] siết kiểu TranslationKey
│   ├── is-valid-date-of-birth.decorator.ts # [MOD] trả về ValidationKey
│   └── is-valid-password.decorator.ts    # [MOD] dùng ValidationKey
├── enum/
│   └── locale.enum.ts                    # [NEW] AppLocale { EN = 'en', VI = 'vi' }
├── exception/
│   └── server.exception.ts               # [MOD] lưu messageKey & messageParams
├── filter/
│   └── all-exception.filter.ts           # [MOD] dịch ServerException, ThrottlerException, 404, 500
├── i18n/                                 # [NEW] Hạ tầng i18n tập trung
│   ├── en.translation.ts                 # Từ điển Tiếng Anh (mặc định, nguồn gốc cho TranslationKey)
│   ├── vi.translation.ts                 # Từ điển Tiếng Việt (satisfies Record<TranslationKey, string>)
│   ├── i18n.type.ts                      # TranslationKey, TranslationParams
│   ├── i18n.context.ts                   # AsyncLocalStorage<AppLocale>
│   ├── i18n.service.ts                   # I18nService (translate, resolveRequestLocale, isTranslationKey)
│   └── i18n.module.ts                    # @Global() I18nModule
├── interceptor/
│   └── response.interceptor.ts           # [MOD] dịch @ResponseMessage theo locale
├── interface/
│   └── request-with-id.interface.ts      # [MOD] bổ sung locale?: AppLocale
├── middleware/
│   └── i18n.middleware.ts                # [NEW] parse Accept-Language, set headers & AsyncLocalStorage
├── pipe/
│   └── parse-uuid-param.pipe.ts          # [MOD] truyền messageKey validation.uuidInvalid
└── util/
    ├── parse-accept-language.util.ts     # [NEW] parser RFC 7231 Accept-Language
    └── format-validation-errors.util.ts  # [MOD] dịch constraint keys & WHITELIST property errors
```

---

## 4. Hợp đồng giao tiếp với Frontend (`react-project-base`)

| Thành phần | Quy ước |
| :--- | :--- |
| **Request Header từ FE** | `Accept-Language: en` hoặc `Accept-Language: vi` (đính kèm trên mọi request của `httpClient` và `refreshHttpClient`) |
| **Fallback khi thiếu/sai header** | `en` (`DEFAULT_LOCALE`) |
| **Response Headers từ BE** | `Content-Language: en \| vi` và `Vary: Accept-Language` |
| **Trường được dịch** | `SuccessResponseDto.message`, `HttpErrorResponseDto.message`, `HttpErrorResponseDto.details[field][]` |
| **Trường KHÔNG dịch** | `errorCode` (`ServerExceptionType`), enum giá trị dữ liệu (`male`/`female`/`other`, role codes, permission codes), field names trong `details` (`email`, `password`, ...) |

### Ví dụ phản hồi lỗi `422` theo 2 ngôn ngữ

**Khi gửi `Accept-Language: en` (hoặc không gửi header):**
```json
{
  "success": false,
  "statusCode": 422,
  "errorCode": "request_payload_validation_error",
  "message": "Invalid request payload, please check your input",
  "details": {
    "email": ["Email address is invalid"],
    "extraField": ["Field \"extraField\" is not allowed"]
  },
  "timestamp": "2026-12-12T14:00:00.000Z"
}
```

**Khi gửi `Accept-Language: vi`:**
```json
{
  "success": false,
  "statusCode": 422,
  "errorCode": "request_payload_validation_error",
  "message": "Dữ liệu gửi lên chưa hợp lệ, vui lòng kiểm tra lại",
  "details": {
    "email": ["Email không đúng định dạng"],
    "extraField": ["Trường \"extraField\" không được phép gửi lên"]
  },
  "timestamp": "2026-12-12T14:00:00.000Z"
}
```

---

## 5. Hướng dẫn mở rộng sau này

- **Thêm key thông điệp mới:**
  1. Thêm key + bản dịch tiếng Anh vào `src/common/i18n/en.translation.ts`.
  2. TypeScript lập tức báo lỗi ở `src/common/i18n/vi.translation.ts` cho đến khi bổ sung bản dịch tiếng Việt tương ứng.
  3. Dùng key mới qua `ERROR_RESPONSE`, `RESPONSE_MESSAGE`, `VALIDATION_MESSAGE` hoặc trực tiếp qua `I18nService.translate(...)`.
- **Thêm ngôn ngữ mới (ví dụ Tiếng Nhật `ja`):**
  1. Thêm `JA = 'ja'` vào `AppLocale` và `SUPPORTED_LOCALES`.
  2. Tạo `src/common/i18n/ja.translation.ts` với `satisfies Record<TranslationKey, string>`.
  3. Đăng ký vào map từ điển trong `I18nService`.

---

## 6. Tài liệu liên quan

- [AGENTS.md](../../AGENTS.md) — 5 nguyên tắc coding bắt buộc của `nest-base`
- [Theo dõi tiến độ các Phase](./README.md)
- [Phase 1 — Hạ tầng i18n Cốt lõi](./phase-1.md)
- [Phase 2 — Từ điển Dịch Strict TypeScript & Translation Keys](./phase-2.md)
- [Phase 3 — Tích hợp vào Pipeline Response / Exception / Validation](./phase-3.md)
- [Phase 4 — Tài liệu Swagger, Kiểm chứng End-to-End & Hardening](./phase-4.md)
