# Phase 1 — Hạ tầng i18n Cốt lõi (`AppLocale`, `Accept-Language` Parser, `AsyncLocalStorage`, `I18nModule` & `I18nMiddleware`)

- **Trạng thái:** `[ ]` Chưa thực hiện
- **Quay lại:** [File tổng tiến độ](./README.md) · [Tổng quan kiến trúc](./overview.md)

---

## 1. Mục tiêu

Xây dựng lớp nền tảng i18n hoàn toàn độc lập, không phụ thuộc thư viện bên ngoài, đảm bảo type-safety 100% và tương thích trọn vẹn với NestJS 12 + Node ESM (`nodenext`) + TypeScript 6: nhận diện ngôn ngữ từ `Accept-Language`, truyền ngữ cảnh `locale` xuyên suốt vòng đời request bằng `AsyncLocalStorage`, và cung cấp `I18nService` toàn cục.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- Tuân thủ [AGENTS.md](../../AGENTS.md):
  - Tuyệt đối cấm `any` dưới mọi hình thức; dùng `unknown` + type guard cho mọi đầu vào từ HTTP header.
  - Đặt file đúng vị trí chức năng: enum ở `src/common/enum/`, constant ở `src/common/constant/`, util thuần ở `src/common/util/`, middleware ở `src/common/middleware/`, phần lõi i18n ở `src/common/i18n/`.
  - Không tạo file test mới trừ khi người dùng yêu cầu.
- Mặc định hệ thống là **`AppLocale.EN` (`en`)**, hỗ trợ thêm **`AppLocale.VI` (`vi`)**.

---

## 3. Checklist đầu việc chi tiết

- [ ] **Định nghĩa `AppLocale` (`src/common/enum/locale.enum.ts`)**
  - *Công việc:* Khai báo enum `AppLocale { EN = 'en', VI = 'vi' }`.
  - *Tác dụng:* Chuẩn hóa tập ngôn ngữ được hỗ trợ ở mức kiểu dữ liệu cho toàn bộ hệ thống.

- [ ] **Khai báo hằng số i18n (`src/common/constant/i18n.constant.ts`)**
  - *Công việc:* Export `DEFAULT_LOCALE = AppLocale.EN`, `SUPPORTED_LOCALES`, `ACCEPT_LANGUAGE_HEADER = 'accept-language'`, `CONTENT_LANGUAGE_HEADER = 'Content-Language'`, `VARY_HEADER = 'Vary'`, cùng các hằng số trọng số `q` (`DEFAULT_QUALITY_WEIGHT = 1`, `MIN_QUALITY_WEIGHT = 0`, `MAX_QUALITY_WEIGHT = 1`).
  - *Tác dụng:* Tránh mọi magic string/number trong middleware và parser.

- [ ] **Xây dựng bộ phân tích `Accept-Language` (`src/common/util/parse-accept-language.util.ts`)**
  - *Công việc:* Viết hàm thuần `parseAcceptLanguage(headerValue: string | string[] | undefined): AppLocale`:
    - Hỗ trợ cả giá trị chuỗi đơn và mảng chuỗi từ Express `req.headers`.
    - Tách danh sách ngôn ngữ kèm tham số `;q=0.x`, lọc bỏ tag có `q <= 0` hoặc không hợp lệ, sắp xếp giảm dần theo `q` (stable sort).
    - Chuẩn hóa mã vùng về mã ngôn ngữ gốc (`vi-VN` → `vi`, `en-GB` → `en`).
    - Trả về `AppLocale` đầu tiên khớp trong `SUPPORTED_LOCALES`, fallback `DEFAULT_LOCALE` (`en`).
  - *Tác dụng:* Đàm phán ngôn ngữ chuẩn xác với mọi trình duyệt, Axios client, curl và công cụ test API.

- [ ] **Thiết lập `AsyncLocalStorage` context (`src/common/i18n/i18n.context.ts`)**
  - *Công việc:* Khởi tạo `AsyncLocalStorage<AppLocale>` từ `node:async_hooks`, export 2 hàm `runWithLocale<T>(locale: AppLocale, callback: () => T): T` và `getLocaleFromContext(): AppLocale | undefined`.
  - *Tác dụng:* Cho phép các thành phần không trực tiếp nhận `Request` (như `ValidationPipe.exceptionFactory` hoặc service bất kỳ) đọc được `locale` của request hiện tại an toàn trong môi trường xử lý song song.

- [ ] **Định nghĩa types, `I18nService` và `@Global() I18nModule` (`src/common/i18n/`)**
  - *Công việc:*
    - `i18n.type.ts`: khai báo `TranslationKey`, `TranslationParams`, `LocaleAwareRequest`.
    - `i18n.service.ts`: cung cấp `getCurrentLocale()`, `resolveRequestLocale(request)`, `isTranslationKey(value)`, và `translate(key, locale?, params?)` (nội suy placeholder `{param}` an toàn).
    - `i18n.module.ts`: đóng gói `@Global() @Module({ providers: [I18nService], exports: [I18nService] })`.
  - *Tác dụng:* Cung cấp 1 điểm dịch duy nhất, tái sử dụng ở interceptor, filter, pipe và mọi module nghiệp vụ.

- [ ] **Tạo `I18nMiddleware` & mở rộng `RequestWithId`**
  - *Công việc:*
    - Thêm `locale?: AppLocale` vào `src/common/interface/request-with-id.interface.ts`.
    - Tạo `src/common/middleware/i18n.middleware.ts`: đọc `Accept-Language`, gán `request.locale`, set header `Content-Language` và `Vary: Accept-Language`, rồi gọi `runWithLocale(locale, () => next())`.
  - *Tác dụng:* Mọi request vào server đều tự động có ngữ cảnh ngôn ngữ và response headers chuẩn HTTP.

---

## 4. Danh sách file dự kiến tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/common/enum/locale.enum.ts` | Enum `AppLocale` (`en`, `vi`) |
| Mới | `src/common/constant/i18n.constant.ts` | Hằng số ngôn ngữ mặc định, danh sách hỗ trợ & tên header HTTP |
| Mới | `src/common/util/parse-accept-language.util.ts` | Hàm thuần parse header `Accept-Language` chuẩn RFC 7231 |
| Mới | `src/common/i18n/i18n.context.ts` | `AsyncLocalStorage<AppLocale>` lưu ngữ cảnh ngôn ngữ theo request |
| Mới | `src/common/i18n/i18n.type.ts` | Các kiểu TypeScript strict cho translation key & params |
| Mới | `src/common/i18n/i18n.service.ts` | Service dịch thông điệp và truy xuất locale của request |
| Mới | `src/common/i18n/i18n.module.ts` | Global NestJS module export `I18nService` |
| Mới | `src/common/middleware/i18n.middleware.ts` | Middleware gán `request.locale`, `Content-Language`, `Vary` & mở `AsyncLocalStorage` |
| Sửa | `src/common/interface/request-with-id.interface.ts` | Bổ sung trường optional `locale?: AppLocale` |

---

## 5. Tiêu chí hoàn thành Phase 1

- [ ] `parseAcceptLanguage` xử lý đúng các case: `undefined`, `""`, `"vi"`, `"vi-VN,vi;q=0.9,en-US;q=0.8"`, `"fr-FR,en;q=0.8"`, `"vi;q=0,en;q=0.5"`, `"ja-JP"`.
- [ ] `I18nService.translate` nội suy chính xác chuỗi có nhiều placeholder `{min}`, `{max}`, `{property}`.
- [ ] `yarn lint` và `yarn build` pass với 0 lỗi.
