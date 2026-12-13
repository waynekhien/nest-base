import { AUTH_COOKIE_PATH } from './auth.constant.js';

export const OAUTH_ROUTE_PATH = 'oauth';
export const OAUTH_COOKIE_PATH = `${AUTH_COOKIE_PATH}/${OAUTH_ROUTE_PATH}`;
export const DEFAULT_OAUTH_STATE_COOKIE_NAME = 'oauth_state';

export const OAUTH_PROVIDER_ACCOUNT_ID_MAX_LENGTH = 255;
export const OAUTH_PROVIDER_EMAIL_MAX_LENGTH = 255;
export const OAUTH_STATE_SECRET_MIN_LENGTH = 32;
export const OAUTH_STATE_TTL_SECONDS = 600;
export const OAUTH_EXCHANGE_CODE_TTL_MS = 60_000;
