export const PASSWORD_SALT_ROUNDS = 10;
export const PASSWORD_MIN_LENGTH = 8;
// bcrypt chỉ sử dụng tối đa 72 byte UTF-8 đầu tiên của password
export const PASSWORD_MAX_LENGTH = 72;
export const PASSWORD_MAX_BYTES = 72;
export const PASSWORD_STRENGTH_PATTERN =
  /^(?!\s)(?=.*[a-z])(?=.*[A-Z])(?=.*\d).*(?<!\s)$/;
export const BCRYPT_HASH_LENGTH = 60;
export const INITIAL_TOKEN_VERSION = 0;
export const TOKEN_VERSION_INCREMENT = 1;
export const NAME_MAX_LENGTH = 100;
export const EMAIL_MAX_LENGTH = 255;
export const DESCRIPTION_MAX_LENGTH = 500;
export const PHONE_MAX_LENGTH = 20;
export const PHONE_PATTERN = /^\+?[0-9](?:[\s-]?[0-9]){6,19}$/;
export const PHONE_INVALID_MESSAGE =
  'Số điện thoại không hợp lệ (7–20 chữ số, có thể bắt đầu bằng +)';
export const DATE_OF_BIRTH_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
export const DATE_OF_BIRTH_MIN_YEAR = 1900;
