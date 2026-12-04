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
export const PHONE_MAX_LENGTH = 20;
export const PHONE_PATTERN = /^\+?[0-9](?:[\s-]?[0-9]){6,19}$/;
export const PHONE_INVALID_MESSAGE =
  'Phone number must contain 7 to 20 digits, may start with +, and may use single spaces or hyphens as separators';
