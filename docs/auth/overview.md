# Tài liệu Tổng quan — Đăng nhập, Đăng ký & Cập nhật thông tin tài khoản (BE)

Tài liệu đặc tả tổng quan kiến trúc xác thực, danh sách đầu mục API, quy tắc validate dữ liệu và mã lỗi cho nhóm tính năng **Đăng nhập**, **Đăng ký**, **Cập nhật thông tin tài khoản**, **Đổi mật khẩu** và **Quản lý phiên** trong `nest-base`.

---

## 1. Tổng quan kiến trúc & Quy ước chung

### 1.1 Base URL & Tài liệu tương tác
- **API Base URL (local):** `http://localhost:3000/api/v1`
- **Auth Prefix:** `/api/v1/auth`
- **Swagger UI:** `http://localhost:3000/api/docs` (mặc định bật ở `development`, tắt ở `production`, điều khiển qua `SWAGGER_ENABLED`)

### 1.2 Cơ chế xác thực JWT (Access Token + Refresh Token Rotation)
- **Access Token:**
  - Gửi qua HTTP Header: `Authorization: Bearer <accessToken>`
  - Thời hạn mặc định: `15m` (`JWT_ACCESS_EXPIRES_IN`), ký bằng `JWT_ACCESS_SECRET`, payload chứa `sub`, `email`, `tokenVersion`, `tokenType: 'access'`.
  - Mỗi request yêu cầu xác thực đi qua `JwtAuthGuard` → `JwtAccessStrategy`, nạp trực tiếp bản ghi `User` cùng `roles` và `permissions` từ PostgreSQL, đồng thời đối chiếu `payload.tokenVersion === user.tokenVersion`. Nhờ vậy, khi tài khoản bị vô hiệu hóa (`isActive = false`), đổi mật khẩu, `logout-all`, hoặc thay đổi vai trò/quyền, thay đổi có hiệu lực **ngay lập tức** mà không phải chờ hết `15m`.
- **Refresh Token:**
  - Đặt hoàn toàn trong **`HttpOnly Cookie`** (tên mặc định `refresh_token`, `Path=/api/v1/auth`, `SameSite=Lax` mặc định, tự bật `Secure` ở `production`, cấu hình qua các biến `AUTH_COOKIE_*`), ký bằng `JWT_REFRESH_SECRET` (bắt buộc khác `JWT_ACCESS_SECRET`). **Không** truyền hoặc trả `refreshToken` trong JSON body.
  - Các endpoint đọc cookie (`POST /api/v1/auth/refresh`, `POST /api/v1/auth/logout`) được bảo vệ thêm bởi `CookieCsrfGuard` (bắt buộc header `X-Requested-With: XMLHttpRequest`, chặn `Sec-Fetch-Site: cross-site` khi `SameSite !== 'none'`, và đối chiếu `Origin`/`Referer` với `CORS_ORIGINS`).
  - Toàn bộ response của `/api/v1/auth/*` luôn đính kèm header `Cache-Control: no-store`.
  - Thời hạn mặc định: `7d` (`JWT_REFRESH_EXPIRES_IN`, bắt buộc có đơn vị thời gian), lưu dạng hash SHA-256 trong bảng `refresh_tokens` kèm `revokedAt` và `replacedByTokenId`.
  - Hỗ trợ **Token Rotation** kèm khóa `pessimistic_write` và **Reuse Detection** chuẩn xác: mỗi lần làm mới kiểm tra trạng thái `user.isActive` trước `revokedAt` (đảm bảo trả đúng `403 user_deactivated` nếu tài khoản đã bị khóa), sau đó đánh dấu `revokedAt` và ghi `replacedByTokenId = newTokenId` cho token cũ rồi phát hành `accessToken` mới + xoay vòng cookie mới. Nếu một token **đã xoay vòng** (`revokedAt !== null && replacedByTokenId !== null`) bị tái sử dụng, hệ thống kích hoạt Reuse Detection (tăng `user.tokenVersion` và thu hồi toàn bộ `refresh_tokens`); còn token bị thu hồi chủ động (`replacedByTokenId === null`) chỉ bị từ chối `401 invalid_refresh_token` kèm xóa cookie.
  - Cron job `@nestjs/schedule` chạy lúc `03:00` hằng ngày tự động dọn các bản ghi `refresh_tokens` đã hết hạn.

### 1.3 Chuẩn Response & Error

**Thành công (`200 OK` / `201 Created`) — bọc bởi `ResponseInterceptor`:**
```json
{
  "success": true,
  "message": "Yêu cầu thành công",
  "data": {}
}
```
> Các endpoint trả `204 No Content` (`logout`, `logout-all`, `change-password`) trả về **body rỗng hoàn toàn**. Các endpoint `200`/`201` có thể gắn `@ResponseMessage(...)` để trả thông điệp nghiệp vụ cụ thể (ví dụ `Đăng nhập thành công`, `Cập nhật thông tin cá nhân thành công`).

**Lỗi (`4xx` / `5xx`) — chuẩn hóa bởi `AllExceptionFilter`:**
```json
{
  "success": false,
  "statusCode": 422,
  "errorCode": "request_payload_validation_error",
  "message": "Dữ liệu gửi lên chưa hợp lệ, vui lòng kiểm tra lại",
  "details": {
    "email": ["Email không đúng định dạng"],
    "phone": [
      "Số điện thoại không hợp lệ (7–20 chữ số, có thể bắt đầu bằng +)"
    ]
  },
  "timestamp": "2026-12-04T13:30:00.000Z"
}
```
> **Lưu ý:**
> - Trường `details` chỉ được trả về khi `NODE_ENV !== 'production'`.
> - Mọi response đều đính kèm header `X-Request-Id` phục vụ truy vết log.
> - Global `ValidationPipe` bật `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`: mọi thuộc tính thừa không có trong DTO sẽ bị từ chối với HTTP `422`.

---

## 2. Mô hình dữ liệu & Quy tắc Validate

### 2.1 Cấu trúc đối tượng `UserResponseDto`
Tất cả API trả về thông tin người dùng đều thống nhất theo cấu trúc sau (không bao giờ trả về `password` hay `tokenVersion`):

| Trường | Kiểu dữ liệu | Nullable | Mô tả |
| :--- | :--- | :---: | :--- |
| `id` | `string` (UUID) | Không | Mã định danh người dùng |
| `email` | `string` | Không | Email đăng nhập (chữ thường, duy nhất) |
| `name` | `string` | Không | Tên hiển thị |
| `description` | `string \| null` | Có | Mô tả ngắn về người dùng |
| `gender` | `'male' \| 'female' \| 'other' \| null` | Có | Giới tính (`UserGender`) |
| `phone` | `string \| null` | Có | Số điện thoại liên hệ |
| `isActive` | `boolean` | Không | Trạng thái hoạt động của tài khoản |
| `roles` | `string[]` | Không | Danh sách mã vai trò (đã sắp xếp tăng dần), ví dụ `["user"]` |
| `permissions` | `string[]` | Không | Danh sách mã quyền hiệu lực tổng hợp từ các vai trò |
| `createdAt` | `string` (ISO 8601) | Không | Thời điểm tạo tài khoản |
| `updatedAt` | `string` (ISO 8601) | Không | Thời điểm cập nhật gần nhất |

### 2.2 Quy tắc chuẩn hóa & Validate đầu vào

| Trường | Chuẩn hóa (`@Transform`) | Quy tắc Validate |
| :--- | :--- | :--- |
| `email` | `trim().toLowerCase()` | Định dạng email hợp lệ, tối đa `255` ký tự, duy nhất trong hệ thống |
| `name` | `trim()` | Chuỗi không rỗng, tối đa `100` ký tự |
| `password` (đăng ký / mật khẩu mới) | Giữ nguyên | Tối thiểu `8` ký tự, tối đa `72` bytes UTF-8, bắt buộc có ít nhất 1 chữ thường (`a-z`), 1 chữ hoa (`A-Z`), 1 chữ số (`0-9`), không có khoảng trắng đầu hoặc cuối |
| `password` (đăng nhập / mật khẩu hiện tại) | Giữ nguyên | Chuỗi không rỗng, tối đa `72` ký tự |
| `description` | Giữ nguyên | Chuỗi tùy chọn tối đa `500` ký tự hoặc `null` (truyền `null` để xóa giá trị hiện tại) |
| `gender` | `trim().toLowerCase()` | Giá trị thuộc enum `UserGender` (`male`, `female`, `other`) hoặc `null` (truyền `null` để xóa) |
| `phone` | `trim()` | Chuỗi tối đa `20` ký tự, khớp `/^\+?[0-9](?:[\s-]?[0-9]){6,19}$/` (7–20 chữ số, có thể bắt đầu bằng `+`, cho phép dấu cách đơn hoặc `-` ngăn cách), không ràng buộc `UNIQUE`, hoặc `null` (truyền `null` để xóa) |

---

## 3. Danh sách đầu mục API (`/api/v1/auth`)

| Nhóm | Method | Endpoint | Xác thực | Rate Limit | HTTP thành công | Mô tả |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- |
| Đăng ký | `POST` | `/api/v1/auth/register` | Public | 5 req / phút | `201 Created` | Đăng ký tài khoản mới (gán mặc định vai trò `user`), trả về `UserResponseDto` (không tự cấp phiên/cookie) |
| Đăng nhập | `POST` | `/api/v1/auth/login` | Public | 10 req / phút | `200 OK` | Đăng nhập bằng email & mật khẩu, trả về `{ accessToken, user }` và đặt `HttpOnly Cookie` `refresh_token` |
| Tài khoản | `GET` | `/api/v1/auth/me` | Bearer JWT | 100 req / phút | `200 OK` | Lấy thông tin tài khoản, vai trò và quyền đang đăng nhập |
| Tài khoản | `PATCH` | `/api/v1/auth/me` | Bearer JWT | 100 req / phút | `200 OK` | Cập nhật thông tin cá nhân (`name`, `description`, `gender`, `phone`) |
| Tài khoản | `PATCH` | `/api/v1/auth/change-password` | Bearer JWT | 5 req / phút | `204 No Content` | Đổi mật khẩu cá nhân, tăng `tokenVersion`, thu hồi toàn bộ refresh token cũ và xóa cookie hiện tại |
| Phiên | `POST` | `/api/v1/auth/refresh` | Cookie + CSRF | 20 req / phút | `200 OK` | Làm mới `accessToken` và xoay vòng `HttpOnly Cookie` `refresh_token` (body rỗng) |
| Phiên | `POST` | `/api/v1/auth/logout` | Cookie + CSRF | 20 req / phút | `204 No Content` | Đăng xuất, thu hồi refresh token hiện tại và xóa `HttpOnly Cookie` (body rỗng) |
| Phiên | `POST` | `/api/v1/auth/logout-all` | Bearer JWT | 100 req / phút | `204 No Content` | Đăng xuất toàn bộ thiết bị (tăng `tokenVersion`, thu hồi mọi refresh token và xóa cookie hiện tại) |

> **Phân biệt phạm vi:** Các thao tác quản trị viên tạo/sửa/xóa/tìm kiếm người dùng khác (bao gồm chỉnh sửa `email`, `isActive`, `roleCodes`, lọc `gender`, tìm kiếm theo `email`/`name`/`phone`) nằm riêng tại nhóm `/api/v1/admin/users/*` và yêu cầu quyền RBAC `users.*`.

---

## 4. Chi tiết từng Endpoint

### 4.1 Đăng ký tài khoản — `POST /api/v1/auth/register`
- **Xác thực:** Public (`@Public()`)
- **Rate limit:** `5` request / `60` giây
- **Hành vi nghiệp vụ:**
  - Chạy trong một database transaction: kiểm tra trùng `email`, hash mật khẩu bằng bcrypt (`saltRounds = 10`), gán mặc định vai trò `user`, kích hoạt `isActive = true` và trả về thông tin người dùng (`UserResponseDto`). Không tự cấp token hay đặt cookie phiên.

**Request Body:**

| Trường | Kiểu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `email` | `string` | Có | Email đăng ký (tự động `trim().toLowerCase()`) |
| `name` | `string` | Có | Tên hiển thị |
| `password` | `string` | Có | Mật khẩu đạt chuẩn độ mạnh (8 ký tự – 72 bytes UTF-8) |
| `description` | `string \| null` | Không | Mô tả ngắn về bản thân |
| `gender` | `'male' \| 'female' \| 'other' \| null` | Không | Giới tính |
| `phone` | `string \| null` | Không | Số điện thoại liên hệ |

```json
{
  "email": "member@example.com",
  "name": "Nguyen Van A",
  "password": "StrongPassword123",
  "description": "Backend developer",
  "gender": "male",
  "phone": "0912345678"
}
```

**Response `201 Created`:**
```json
{
  "success": true,
  "message": "Đăng ký tài khoản thành công",
  "data": {
    "id": "3f1c2a4e-8b7d-4c1a-9e0f-5a6b7c8d9e10",
    "email": "member@example.com",
    "name": "Nguyen Van A",
    "description": "Backend developer",
    "gender": "male",
    "phone": "0912345678",
    "isActive": true,
    "roles": ["user"],
    "permissions": [],
    "createdAt": "2026-12-04T13:30:00.000Z",
    "updatedAt": "2026-12-04T13:30:00.000Z"
  }
}
```

**Mã lỗi có thể gặp:** `409 user_already_exists`, `422 request_payload_validation_error`, `429 too_many_requests`.

---

### 4.2 Đăng nhập — `POST /api/v1/auth/login`
- **Xác thực:** Public (`@Public()`)
- **Rate limit:** `10` request / `60` giây
- **Hành vi nghiệp vụ:**
  - Chống timing attack / email enumeration bằng cách so khớp dummy bcrypt hash nếu email không tồn tại.
  - Chỉ kiểm tra `user.isActive` **sau khi** xác thực đúng mật khẩu để tránh lộ trạng thái tài khoản khi sai mật khẩu.
  - Phát hành `accessToken` trong JSON body, lưu hash `refreshToken` vào DB và đặt `refreshToken` qua header `Set-Cookie` (`HttpOnly`, `Path=/api/v1/auth`, `SameSite=Lax`, `Secure` ở production).

**Request Body:**

| Trường | Kiểu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `email` | `string` | Có | Email đăng nhập |
| `password` | `string` | Có | Mật khẩu tài khoản |

```json
{
  "email": "member@example.com",
  "password": "StrongPassword123"
}
```

**Response `200 OK`** *(kèm header `Set-Cookie: refresh_token=...; HttpOnly; Path=/api/v1/auth; SameSite=Lax`)*:
```json
{
  "success": true,
  "message": "Đăng nhập thành công",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": "3f1c2a4e-8b7d-4c1a-9e0f-5a6b7c8d9e10",
      "email": "member@example.com",
      "name": "Nguyen Van A",
      "description": "Backend developer",
      "gender": "male",
      "phone": "0912345678",
      "isActive": true,
      "roles": ["user"],
      "permissions": [],
      "createdAt": "2026-12-04T13:30:00.000Z",
      "updatedAt": "2026-12-04T13:30:00.000Z"
    }
  }
}
```

**Mã lỗi có thể gặp:** `401 invalid_credentials`, `403 user_deactivated`, `422 request_payload_validation_error`, `429 too_many_requests`.

---

### 4.3 Lấy thông tin tài khoản hiện tại — `GET /api/v1/auth/me`
- **Xác thực:** `Authorization: Bearer <accessToken>`
- **Hành vi nghiệp vụ:** Trả về thông tin mới nhất của người dùng đang đăng nhập cùng danh sách `roles` và `permissions` hiệu lực nạp từ DB.

**Response `200 OK`:**
```json
{
  "success": true,
  "message": "Yêu cầu thành công",
  "data": {
    "id": "3f1c2a4e-8b7d-4c1a-9e0f-5a6b7c8d9e10",
    "email": "member@example.com",
    "name": "Nguyen Van A",
    "description": "Backend developer",
    "gender": "male",
    "phone": "0912345678",
    "isActive": true,
    "roles": ["user"],
    "permissions": [],
    "createdAt": "2026-12-04T13:30:00.000Z",
    "updatedAt": "2026-12-04T13:30:00.000Z"
  }
}
```

**Mã lỗi có thể gặp:** `401 unauthorized`, `403 user_deactivated`.

---

### 4.4 Cập nhật thông tin tài khoản cá nhân — `PATCH /api/v1/auth/me`
- **Xác thực:** `Authorization: Bearer <accessToken>`
- **Hành vi nghiệp vụ:**
  - Hỗ trợ cập nhật từng phần (partial update): trường nào **không truyền** (`undefined`) sẽ giữ nguyên giá trị cũ; các trường nullable (`description`, `gender`, `phone`) truyền `null` sẽ xóa giá trị về `null`.
  - Không cho phép tự thay đổi `email`, `isActive`, `roles` tại endpoint này.

**Request Body:**

| Trường | Kiểu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `name` | `string` | Không | Tên hiển thị mới (không được rỗng nếu truyền) |
| `description` | `string \| null` | Không | Mô tả mới (truyền `null` để xóa) |
| `gender` | `'male' \| 'female' \| 'other' \| null` | Không | Giới tính mới (truyền `null` để xóa) |
| `phone` | `string \| null` | Không | Số điện thoại mới (truyền `null` để xóa) |

```json
{
  "name": "Khien Nguyen",
  "description": "Fullstack Engineer",
  "gender": "male",
  "phone": "+84 912 345 678"
}
```

**Response `200 OK`:** Trả về `UserResponseDto` sau khi cập nhật (cùng cấu trúc mục `4.3`).

**Mã lỗi có thể gặp:** `401 unauthorized`, `403 user_deactivated`, `404 user_not_found`, `422 request_payload_validation_error`.

---

### 4.5 Đổi mật khẩu cá nhân — `PATCH /api/v1/auth/change-password`
- **Xác thực:** `Authorization: Bearer <accessToken>`
- **Rate limit:** `5` request / `60` giây
- **Hành vi nghiệp vụ:**
  - Xác thực `currentPassword` khớp với mật khẩu đang lưu.
  - Từ chối nếu `newPassword === currentPassword` (`400 password_unchanged`).
  - Trong cùng một transaction: cập nhật mật khẩu mới, **tăng `user.tokenVersion += 1`** (vô hiệu hóa ngay lập tức mọi `accessToken` cũ) và **thu hồi toàn bộ refresh token** đang hoạt động của user (buộc đăng nhập lại trên mọi thiết bị).

**Request Body:**

| Trường | Kiểu | Bắt buộc | Mô tả |
| :--- | :--- | :---: | :--- |
| `currentPassword` | `string` | Có | Mật khẩu hiện tại |
| `newPassword` | `string` | Có | Mật khẩu mới (đạt chuẩn độ mạnh mật khẩu) |

```json
{
  "currentPassword": "StrongPassword123",
  "newPassword": "NewStrongPassword456"
}
```

**Response:** `204 No Content` (body rỗng).

**Mã lỗi có thể gặp:** `400 invalid_current_password`, `400 password_unchanged`, `401 unauthorized`, `403 user_deactivated`, `422 request_payload_validation_error`, `429 too_many_requests`.

---

### 4.6 Làm mới phiên — `POST /api/v1/auth/refresh`
- **Xác thực:** Public (`@Public()`), bảo vệ bởi `CookieCsrfGuard` + `JwtRefreshGuard` (đọc và xác thực `refresh_token` từ `HttpOnly Cookie`)
- **Headers bắt buộc:** `X-Requested-With: XMLHttpRequest` (kèm cookie trình duyệt tự đính kèm khi bật `withCredentials: true`)
- **Rate limit:** `20` request / `60` giây
- **Hành vi nghiệp vụ:**
  - Khóa bản ghi token trong transaction (`pessimistic_write`), đối chiếu `tokenHash`.
  - Kiểm tra trạng thái `user` trước `revokedAt`: nếu user bị vô hiệu hóa (`isActive = false`), thu hồi token hiện tại (nếu chưa thu hồi), xóa cookie và trả `403 user_deactivated`.
  - Nếu token đã bị thu hồi trước đó (`revokedAt !== null`):
    - Nếu `replacedByTokenId !== null` (token đã được xoay vòng sang token mới mà vẫn bị dùng lại): kích hoạt **Reuse Detection** → tăng `user.tokenVersion += 1`, thu hồi toàn bộ refresh token của user, xóa cookie và trả `401 invalid_refresh_token`.
    - Nếu `replacedByTokenId === null` (token bị thu hồi chủ động do `logout` / `logout-all` / `change-password` / `deactivated`): xóa cookie và trả `401 invalid_refresh_token`, không tăng thêm `tokenVersion` và không ảnh hưởng phiên mới.
  - Nếu hợp lệ: cấp `accessToken` mới trong body, đặt `refreshToken` mới qua `Set-Cookie`, đồng thời đánh dấu `revokedAt = now` và `replacedByTokenId = newTokenId` cho token cũ trong cùng transaction.

**Request Body:** Không yêu cầu (rỗng).

**Response `200 OK`** *(kèm header `Set-Cookie: refresh_token=<new>; HttpOnly; Path=/api/v1/auth`)*:
```json
{
  "success": true,
  "message": "Làm mới phiên đăng nhập thành công",
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Mã lỗi có thể gặp:** `401 invalid_refresh_token`, `403 csrf_validation_failed`, `403 user_deactivated`, `429 too_many_requests`.

---

### 4.7 Đăng xuất phiên hiện tại — `POST /api/v1/auth/logout`
- **Xác thực:** Public (`@Public()`), bảo vệ bởi `CookieCsrfGuard` + `JwtRefreshGuard` (đọc và xác thực `refresh_token` từ `HttpOnly Cookie` — hoạt động cả khi access token đã hết hạn)
- **Headers bắt buộc:** `X-Requested-With: XMLHttpRequest`
- **Rate limit:** `20` request / `60` giây
- **Hành vi nghiệp vụ:** Xác thực chữ ký `refresh_token` trong cookie, đối chiếu bản ghi theo `tokenId`, `userId` và `tokenHash` trong DB, thu hồi bản ghi token đó (atomic update với điều kiện `revokedAt IS NULL`) và gửi header `Clear-Cookie` để xóa cookie khỏi trình duyệt (kể cả khi cookie đã hết hạn/hỏng trả `401`).

**Request Body:** Không yêu cầu (rỗng).

**Response:** `204 No Content` (body rỗng, kèm `Clear-Cookie`).

**Mã lỗi có thể gặp:** `401 invalid_refresh_token`, `403 csrf_validation_failed`, `429 too_many_requests`.

---

### 4.8 Đăng xuất mọi thiết bị — `POST /api/v1/auth/logout-all`
- **Xác thực:** `Authorization: Bearer <accessToken>`
- **Hành vi nghiệp vụ:** Trong cùng một transaction, tăng `user.tokenVersion += 1` (vô hiệu hóa ngay lập tức mọi `accessToken` cũ trên các thiết bị khác), thu hồi toàn bộ bản ghi `refresh_tokens` chưa hết hiệu lực (`revokedAt IS NULL`, giữ `replacedByTokenId = null`) và xóa `HttpOnly Cookie` trên trình duyệt hiện tại.

**Request Body:** Không yêu cầu.

**Response:** `204 No Content` (body rỗng, kèm `Clear-Cookie`).

**Mã lỗi có thể gặp:** `401 unauthorized`, `403 user_deactivated`.

---

## 5. Bảng tổng hợp mã lỗi (`errorCode`)

| HTTP Status | `errorCode` | Thông điệp mặc định (`message`) | Ngữ cảnh phát sinh |
| :---: | :--- | :--- | :--- |
| `400` | `invalid_current_password` | `Mật khẩu hiện tại không chính xác` | Nhập sai mật khẩu hiện tại khi gọi `PATCH /auth/change-password` |
| `400` | `password_unchanged` | `Mật khẩu mới phải khác mật khẩu hiện tại` | Mật khẩu mới trùng mật khẩu cũ khi đổi mật khẩu |
| `401` | `unauthorized` | `Bạn cần đăng nhập để thực hiện thao tác này` | Thiếu header `Authorization`, access token sai/hết hạn, `tokenVersion` đã bị thu hồi hoặc user không còn tồn tại |
| `401` | `invalid_credentials` | `Email hoặc mật khẩu không chính xác` | Sai email hoặc mật khẩu khi đăng nhập |
| `401` | `invalid_refresh_token` | `Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại` | Refresh token cookie thiếu, sai, hết hạn, không thuộc user hiện tại hoặc bị tái sử dụng (reuse detected) |
| `403` | `csrf_validation_failed` | `Yêu cầu bị từ chối vì lý do bảo mật, vui lòng tải lại trang và thử lại` | Thiếu header `X-Requested-With: XMLHttpRequest`, `Sec-Fetch-Site: cross-site` không hợp lệ hoặc `Origin`/`Referer` không thuộc `CORS_ORIGINS` |
| `403` | `user_deactivated` | `Tài khoản của bạn đã bị vô hiệu hóa` | Tài khoản đã bị vô hiệu hóa (`isActive = false`) |
| `404` | `user_not_found` | `Không tìm thấy thông tin tài khoản` | Không tìm thấy bản ghi người dùng khi cập nhật |
| `409` | `user_already_exists` | `Email này đã được sử dụng` | Email đăng ký đã tồn tại trong hệ thống |
| `422` | `request_payload_validation_error` | `Dữ liệu gửi lên chưa hợp lệ, vui lòng kiểm tra lại` | Payload sai định dạng, thiếu trường bắt buộc hoặc chứa trường không khai báo trong DTO |
| `429` | `too_many_requests` | `Bạn thao tác quá nhanh, vui lòng thử lại sau ít phút` | Vượt ngưỡng rate limit của endpoint |

---

## 6. Tham chiếu mã nguồn liên quan

- **Controller & Service:** `src/modules/auth/auth.controller.ts`, `src/modules/auth/auth.service.ts`, `src/modules/user/user.service.ts`
- **DTOs:** `src/modules/auth/dto/` (`register.dto.ts`, `login.dto.ts`, `update-profile.dto.ts`, `change-password.dto.ts`, `login-response.dto.ts`, `refresh-token-response.dto.ts`), `src/common/dto/user-response.dto.ts`
- **Entity, Enum & Constants:** `src/common/entity/user.entity.ts`, `src/common/entity/refresh-token.entity.ts`, `src/common/enum/user-gender.enum.ts`, `src/common/constant/auth.constant.ts`, `src/common/constant/user.constant.ts`, `src/common/constant/security.constant.ts`, `src/common/constant/error-response.constant.ts`
- **Guards, Strategies & Cookie Utils:** `src/common/guard/jwt-auth.guard.ts`, `src/common/guard/jwt-refresh.guard.ts`, `src/common/guard/cookie-csrf.guard.ts`, `src/common/strategy/jwt-access.strategy.ts`, `src/common/strategy/jwt-refresh.strategy.ts`, `src/common/util/auth-cookie.util.ts`
- **Tiến độ xây dựng theo Phase:** [docs/auth/README.md](./README.md)
- **Tài liệu Google OAuth 2.0 / OIDC:** [docs/auth/google/overview.md](./google/overview.md) · [docs/auth/google/README.md](./google/README.md)
- **Tài liệu GitHub OAuth 2.0:** [docs/auth/github/overview.md](./github/overview.md) · [docs/auth/github/README.md](./github/README.md)
