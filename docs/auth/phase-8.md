# Phase 8 — Vô hiệu hóa tức thì Access Token (`tokenVersion`) & Chuẩn hóa Reuse Detection (`replacedByTokenId`)

- **Trạng thái:** `[x]` Đã hoàn thành
- **Quay lại:** [File tổng tiến độ](./README.md)

---

## 1. Mục tiêu

Khắc phục 2 điểm hạn chế thực tế trong luồng thu hồi phiên đa thiết bị:
1. Sau khi người dùng gọi `POST /api/v1/auth/logout-all`, `PATCH /api/v1/auth/change-password`, hoặc bị admin đổi mật khẩu / khóa tài khoản, các `accessToken` cũ vẫn còn hiệu lực tối đa `15m` trên thiết bị khác cho đến khi hết hạn.
2. Khi một thiết bị cũ (chưa biết đã bị `logout-all`) tự động gọi `POST /api/v1/auth/refresh` bằng refresh token vừa bị thu hồi, BE trước đây luôn đánh dấu là `reuse_detected` và gọi `revokeAllUserTokens` lần thứ 2 — làm tăng kép `tokenVersion` và đá oan phiên đăng nhập mới trên thiết bị khác.

---

## 2. Checklist đầu việc & tác dụng

- [x] **Thêm cột `users.tokenVersion` và kiểm tra ở `JwtAccessStrategy`**
  - *Đã làm:*
    - Thêm hằng số `INITIAL_TOKEN_VERSION = 0`, `TOKEN_VERSION_INCREMENT = 1` trong `src/common/constant/user.constant.ts` và cột `tokenVersion` (`int`, default `0`) trong `src/common/entity/user.entity.ts` (không trả ra ở `UserResponseDto`).
    - Tạo migration `src/database/migrations/1796824920000-add-user-token-version.ts`.
    - Bổ sung `tokenVersion` vào `JwtAccessPayload`, validate số nguyên không âm trong `isJwtAccessPayload`, và đối chiếu `payload.tokenVersion !== user.tokenVersion` trong `JwtAccessStrategy.validate()` (sau kiểm tra `user.isActive`) → trả `401 unauthorized` ngay lập tức.
  - *Tác dụng:* Mọi `accessToken` đời cũ bị vô hiệu hóa tức thì ngay ở request kế tiếp mà không phát sinh thêm query DB (tận dụng query `User` có sẵn trong `JwtAccessStrategy`).

- [x] **Tăng nguyên tử `tokenVersion` cùng transaction khi thu hồi toàn bộ phiên**
  - *Đã làm:* Dùng `manager.increment(User, { id }, 'tokenVersion', TOKEN_VERSION_INCREMENT)` cùng transaction với thu hồi `refresh_tokens` trong:
    - `AuthService.revokeAllUserTokens` (`logout-all` & `reuse_detected`)
    - `UserService.updatePasswordAndRevokeTokens` (`change-password`)
    - `UserService.saveUserAndRevokeRefreshTokens` (admin đổi mật khẩu / vô hiệu hóa tài khoản)
  - *Giữ nguyên:* `POST /api/v1/auth/logout` (đăng xuất 1 thiết bị) không tăng `tokenVersion` để không ảnh hưởng các thiết bị khác.

- [x] **Phân biệt token xoay vòng (`replacedByTokenId`) với token thu hồi chủ động**
  - *Đã làm:*
    - Thêm cột `replacedByTokenId` (`uuid`, nullable) trong `src/common/entity/refresh-token.entity.ts` kèm migration `src/database/migrations/1796825980000-add-refresh-token-replaced-by.ts`.
    - Trong `AuthService.executeRefreshRotation`: khi xoay token thành công, lưu cả `revokedAt = now` và `replacedByTokenId = issuedTokens.tokenId` cho token cũ.
    - Khi nhận refresh token đã bị thu hồi (`revokedAt !== null`): chỉ kích hoạt `reuse_detected` nếu `replacedByTokenId !== null`; nếu `replacedByTokenId === null` thì trả `401 invalid_refresh_token` (`invalid`) mà không tăng `tokenVersion` và không đá phiên mới.

---

## 3. Kết quả kiểm chứng

- [x] `yarn lint` (`oxlint --type-aware src/ test/`): `0 warnings, 0 errors` (105 files).
- [x] `yarn build` (`nest build`): biên dịch sạch không lỗi.
- [x] `yarn migration:run` & `yarn migration:show`: áp dụng thành công cả 2 migration `AddUserTokenVersion1796824920000` và `AddRefreshTokenReplacedBy1796825980000` (7/7 migration `[X]`).
- [x] Kiểm thử thực tế 2 thiết bị A & B: `logout-all` trên A tăng `tokenVersion` đúng `+1`, đăng nhập lại trên A rồi thao tác trên B → B bị đá ngay về `/auth/login`, `tokenVersion` không tăng thêm và phiên mới trên A vẫn hoạt động bình thường.
