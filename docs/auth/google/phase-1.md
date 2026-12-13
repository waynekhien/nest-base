# Phase 1 — Cơ sở dữ liệu OAuth, Cập nhật `users`, Migration & Biến môi trường Google

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ Google](./README.md) · [Tổng quan kiến trúc Google OAuth](./overview.md)

---

## 1. Mục tiêu

Thiết lập nền tảng cơ sở dữ liệu dùng chung cho OAuth 2.0 (hỗ trợ mở rộng đa nhà cung cấp) và cấu hình biến môi trường cho Google OAuth: cập nhật bảng `users` (`password` nullable, cột generated `hasPassword`, `emailVerifiedAt`), tạo bảng `oauth_accounts` và `oauth_exchange_codes` kèm TypeORM migration, đồng thời bổ sung validation env *all-or-nothing* cho Google và `OAUTH_*`.

---

## 2. Quy tắc & Ràng buộc kỹ thuật

- Tuân thủ [AGENTS.md](../../../AGENTS.md):
  - Entity dùng chung đặt tại `src/common/entity/`, enum tại `src/common/enum/`, constant tại `src/common/constant/`.
  - Cấm `any`; mọi import nội bộ dùng hậu tố `.js` chuẩn ESM `nodenext`; không tạo file test mới.
- Không làm gián đoạn dữ liệu `users` hiện hữu: toàn bộ user cũ đang có `password NOT NULL` nên cột generated `hasPassword` tự động mang giá trị `true`.
- Không lưu Google access/refresh token vào database (Data Minimization).

---

## 3. Checklist đầu việc chi tiết

### 3.1. Enums & Hằng số nền tảng
- [x] **Tạo `src/common/enum/oauth-provider.enum.ts`**
  - *Công việc:* Khai báo `OAuthProvider { GOOGLE = 'google', GITHUB = 'github' }`.
  - *Tác dụng:* Chuẩn hóa enum đa nhà cung cấp ngay từ migration đầu tiên để tránh phải `ALTER TYPE` PostgreSQL khi bổ sung GitHub.

- [x] **Tạo `src/common/enum/oauth-intent.enum.ts`**
  - *Công việc:* Khai báo `OAuthIntent { LOGIN = 'login', LINK = 'link' }`.
  - *Tác dụng:* Tách bạch luồng đăng nhập/đăng ký với luồng liên kết tài khoản từ `/account`.

- [x] **Tạo `src/common/constant/oauth.constant.ts` (nhóm giới hạn & cookie mặc định)**
  - *Công việc:* Khai báo `OAUTH_ROUTE_PATH = 'oauth'`, `OAUTH_COOKIE_PATH`, `DEFAULT_OAUTH_STATE_COOKIE_NAME = 'oauth_state'`, `OAUTH_PROVIDER_ACCOUNT_ID_MAX_LENGTH = 255`, `OAUTH_PROVIDER_EMAIL_MAX_LENGTH = 255`, `OAUTH_STATE_SECRET_MIN_LENGTH = 32`, `OAUTH_STATE_TTL_SECONDS = 600`, `OAUTH_EXCHANGE_CODE_TTL_MS = 60_000`.
  - *Tác dụng:* Loại bỏ hoàn toàn magic strings/numbers trong entity và validation env.

### 3.2. Entities & `UserResponseDto`
- [x] **Tạo `src/common/entity/oauth-account.entity.ts`**
  - *Công việc:* Ánh xạ bảng `oauth_accounts` với `id` (`uuid` PK), `userId` (`uuid`, `@Index()`, FK `ON DELETE CASCADE`), `provider` (`enumName: 'oauth_accounts_provider_enum'`), `providerAccountId` (`varchar(255)`), `providerEmail` (`varchar(255)`, `nullable: true`), `createdAt`, `updatedAt`, cùng 2 unique constraints:
    - `UQ_oauth_accounts_provider_account (provider, providerAccountId)`
    - `UQ_oauth_accounts_user_provider (userId, provider)`
  - *Tác dụng:* Ngăn 1 tài khoản Google gắn cho nhiều user và giới hạn mỗi user tối đa 1 tài khoản Google.

- [x] **Tạo `src/common/entity/oauth-exchange-code.entity.ts`**
  - *Công việc:* Ánh xạ bảng `oauth_exchange_codes` với `id` (`uuid` PK), `userId` (`uuid`, `@Index()`, FK `ON DELETE CASCADE`), `provider`, `codeHash` (`varchar(64)`, `unique: true`), `expiresAt` (`timestamptz`, `@Index()`), `consumedAt` (`timestamptz`, `nullable: true`), `createdAt`.
  - *Tác dụng:* Lưu trữ an toàn hash SHA-256 của mã đổi phiên một lần (TTL 60s).

- [x] **Cập nhật `src/common/entity/user.entity.ts`**
  - *Công việc:*
    - Đổi `password` sang `nullable: true` (`password: string | null`, giữ `select: false`).
    - Thêm cột generated `hasPassword`: `@Column({ type: 'boolean', insert: false, update: false, generatedType: 'STORED', asExpression: '"password" IS NOT NULL' }) readonly hasPassword: boolean;`.
    - Thêm `emailVerifiedAt: Date | null` (`timestamptz`, `nullable: true`).
    - Thêm quan hệ `@OneToMany(() => OAuthAccount, (account) => account.user) oauthAccounts: OAuthAccount[];`.
  - *Tác dụng:* Hỗ trợ tài khoản Google-only không mật khẩu, theo dõi xác minh email và luôn trả chính xác `hasPassword` mà không làm lộ hash mật khẩu.

- [x] **Cập nhật `src/common/dto/user-response.dto.ts` và `src/common/util/map-user-to-response.util.ts`**
  - *Công việc:* Bổ sung `hasPassword: boolean` vào `UserResponseDto` (kèm `@ApiProperty`) và ánh xạ `hasPassword: user.hasPassword` trong `mapUserToResponseDto`.
  - *Tác dụng:* Cho phép FE biết tài khoản có mật khẩu hay chưa để hiển thị đúng UI trên `/account`.

### 3.3. TypeORM Migration
- [x] **Tạo & chạy migration `add-oauth-accounts-and-exchange-codes`**
  - *Công việc:* Sinh migration cập nhật `users` (`DROP NOT NULL` trên `password`, thêm `hasPassword` generated stored, thêm `emailVerifiedAt`), tạo `oauth_accounts_provider_enum`, bảng `oauth_accounts`, bảng `oauth_exchange_codes` cùng đầy đủ index, unique constraint và FK `ON DELETE CASCADE`. Kiểm tra kỹ `up()` và `down()`.
  - *Tác dụng:* Đảm bảo đồng bộ lược đồ DB sạch theo chuẩn `DB_SYNCHRONIZE=false`.

### 3.4. Validate Biến môi trường Google & OAuth chung
- [x] **Cập nhật `src/config/env.validation.ts` và `.env.example`**
  - *Công việc:*
    - Thêm các biến tùy chọn: `OAUTH_STATE_SECRET`, `OAUTH_FRONTEND_CALLBACK_URL`, `OAUTH_STATE_COOKIE_NAME` (mặc định `'oauth_state'`), `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`.
    - Trong `.superRefine()`:
      1. Nhóm Google (`GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL`) phải khai báo **đủ cả 3 hoặc cùng để trống**; kiểm tra `GOOGLE_CALLBACK_URL` là URL `http`/`https` hợp lệ.
      2. Nếu Google được cấu hình → bắt buộc có `OAUTH_STATE_SECRET` (≥ 32 ký tự, **khác** `JWT_ACCESS_SECRET` và `JWT_REFRESH_SECRET`) và `OAUTH_FRONTEND_CALLBACK_URL` (URL `http`/`https` hợp lệ).
      3. Ở `production`, origin của `OAUTH_FRONTEND_CALLBACK_URL` bắt buộc nằm trong `CORS_ORIGINS`.
    - Cập nhật `.env.example` kèm ghi chú callback local qua Vite proxy (`http://localhost:5173/api/v1/auth/oauth/google/callback`).
  - *Tác dụng:* Fail-fast mọi cấu hình Google thiếu/sai ngay lúc khởi động nhưng vẫn cho phép boot bình thường khi chưa bật Google OAuth.

---

## 4. Danh sách file dự kiến tạo mới / chỉnh sửa

| Loại | Đường dẫn | Vai trò |
| :--- | :--- | :--- |
| Mới | `src/common/enum/oauth-provider.enum.ts` | Enum `OAuthProvider` (`google`, `github`) |
| Mới | `src/common/enum/oauth-intent.enum.ts` | Enum `OAuthIntent` (`login`, `link`) |
| Mới | `src/common/constant/oauth.constant.ts` | Hằng số OAuth dùng chung (path, cookie, TTL, độ dài cột) |
| Mới | `src/common/entity/oauth-account.entity.ts` | Entity `oauth_accounts` |
| Mới | `src/common/entity/oauth-exchange-code.entity.ts` | Entity `oauth_exchange_codes` |
| Mới | `src/database/migrations/1797150087493-add-oauth-accounts-and-exchange-codes.ts` | Migration cập nhật `users` và tạo bảng OAuth |
| Sửa | `src/common/entity/user.entity.ts` | `password` nullable, `hasPassword` generated, `emailVerifiedAt`, `oauthAccounts` |
| Sửa | `src/common/dto/user-response.dto.ts` | Bổ sung `hasPassword: boolean` |
| Sửa | `src/common/util/map-user-to-response.util.ts` | Ánh xạ `hasPassword` |
| Sửa | `src/modules/auth/auth.module.ts` | Đăng ký `OAuthAccount`, `OAuthExchangeCode` cho `autoLoadEntities` |
| Sửa | `src/modules/auth/auth.service.ts` | Thu hẹp kiểu an toàn khi `user.password === null` trong `login` & `changePassword` |
| Sửa | `src/config/env.validation.ts` | Validate `OAUTH_*` và nhóm `GOOGLE_*` |
| Sửa | `.env.example` | Thêm mẫu biến môi trường OAuth & Google |

---

## 5. Tiêu chí hoàn thành Phase 1

- [x] `yarn migration:run` chạy sạch trên PostgreSQL (đã kiểm chứng cả `revert` và chạy lại); user cũ có `hasPassword = true`, user tạo mới với `password = null` có `hasPassword = false`.
- [x] `validateEnv` vượt qua khi không cấu hình Google, vượt qua khi cấu hình đủ nhóm Google + `OAUTH_*`, và báo lỗi khi cấu hình thiếu 1 biến hoặc trùng JWT secret / sai origin production.
- [x] `yarn lint` (`0 warnings, 0 errors`, 127 files) và `yarn build` pass sạch.
