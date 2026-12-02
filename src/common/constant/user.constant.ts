export const PASSWORD_SALT_ROUNDS = 10;
export const PASSWORD_MIN_LENGTH = 8;
// bcrypt chỉ sử dụng tối đa 72 byte UTF-8 đầu tiên của password
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_MAX_BYTES = 72;
export const PASSWORD_STRENGTH_PATTERN =
  /^(?!\s)(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*(?<!\s)$/;
export const BCRYPT_HASH_LENGTH = 60;
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 255;
