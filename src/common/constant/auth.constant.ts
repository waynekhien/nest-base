import { API_GLOBAL_PREFIX } from './route-prefix.constant.js';

export const JWT_SECRET_MIN_LENGTH = 32;
export const SHA256_HASH_LENGTH = 64;

// Hash bcrypt giả (10 rounds) dùng để cân bằng thời gian phản hồi khi email không tồn tại lúc đăng nhập
export const DUMMY_BCRYPT_HASH =
  '$2b$10$V3.z1m0pv65KAaG/YHiyveTS7iiBpmXGq1W7w8RQTi5gCFsZOCglS';

export const JWT_ACCESS_STRATEGY = 'jwt';
export const JWT_REFRESH_STRATEGY = 'jwt-refresh';

export const AUTH_ROUTE_PATH = 'auth';
export const AUTH_COOKIE_PATH = `/${API_GLOBAL_PREFIX}/${AUTH_ROUTE_PATH}`;
export const DEFAULT_AUTH_COOKIE_NAME = 'refresh_token';

export const AUTH_COOKIE_SAME_SITE = {
  LAX: 'lax',
  STRICT: 'strict',
  NONE: 'none',
} as const;

export const AUTH_COOKIE_SAME_SITE_VALUES = [
  AUTH_COOKIE_SAME_SITE.LAX,
  AUTH_COOKIE_SAME_SITE.STRICT,
  AUTH_COOKIE_SAME_SITE.NONE,
] as const;

export type AuthCookieSameSite = (typeof AUTH_COOKIE_SAME_SITE_VALUES)[number];

export const DEFAULT_AUTH_COOKIE_SAME_SITE: AuthCookieSameSite =
  AUTH_COOKIE_SAME_SITE.LAX;

export const JWT_TOKEN_TYPE = {
  ACCESS: 'access',
  REFRESH: 'refresh',
} as const;

export type JwtTokenType = (typeof JWT_TOKEN_TYPE)[keyof typeof JWT_TOKEN_TYPE];

export const JWT_EXPIRES_IN_PATTERN =
  /^\d+\s?(years|year|yrs|yr|y|weeks|week|w|days|day|d|hours|hour|hrs|hr|h|minutes|minute|mins|min|m|seconds|second|secs|sec|s|milliseconds|millisecond|msecs|msec|ms)$/i;
