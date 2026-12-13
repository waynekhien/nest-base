export const REQUEST_ID_HEADER = 'x-request-id';
export const REQUEST_ID_MAX_LENGTH = 128;
export const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]+$/;

export const CACHE_CONTROL_HEADER = 'Cache-Control';
export const NO_STORE_CACHE_CONTROL = 'no-store';

export const CORS_WILDCARD = '*';

export const CSRF_HEADER_NAME = 'x-requested-with';
export const CSRF_HEADER_SWAGGER_NAME = 'X-Requested-With';
export const CSRF_HEADER_VALUE = 'XMLHttpRequest';
export const SEC_FETCH_SITE_HEADER = 'sec-fetch-site';
export const SEC_FETCH_SITE_CROSS_SITE = 'cross-site';

export const DEFAULT_THROTTLE_TTL_MS = 60_000;
export const DEFAULT_THROTTLE_LIMIT = 100;

export const AUTH_LOGIN_THROTTLE = {
  limit: 10,
  ttl: 60_000,
} as const;

export const AUTH_REGISTER_THROTTLE = {
  limit: 5,
  ttl: 60_000,
} as const;

export const AUTH_REFRESH_THROTTLE = {
  limit: 20,
  ttl: 60_000,
} as const;

export const AUTH_LOGOUT_THROTTLE = {
  limit: 20,
  ttl: 60_000,
} as const;

export const AUTH_CHANGE_PASSWORD_THROTTLE = {
  limit: 5,
  ttl: 60_000,
} as const;

export const AUTH_SET_PASSWORD_THROTTLE = {
  limit: 5,
  ttl: 60_000,
} as const;

export const AUTH_OAUTH_THROTTLE = {
  limit: 20,
  ttl: 60_000,
} as const;

export const AUTH_OAUTH_LINK_THROTTLE = {
  limit: 10,
  ttl: 60_000,
} as const;

// Chạy lúc 03:00 hằng ngày để dọn các bản ghi refresh_tokens đã hết hạn
export const REFRESH_TOKEN_CLEANUP_CRON = '0 3 * * *';

// Chạy mỗi giờ để dọn các bản ghi oauth_exchange_codes đã hết hạn hoặc đã sử dụng
export const OAUTH_EXCHANGE_CODE_CLEANUP_CRON = '0 * * * *';
