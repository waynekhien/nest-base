import { AUTH_COOKIE_PATH } from './auth.constant.js';

export const OAUTH_ROUTE_PATH = 'oauth';
export const OAUTH_COOKIE_PATH = `${AUTH_COOKIE_PATH}/${OAUTH_ROUTE_PATH}`;
export const DEFAULT_OAUTH_STATE_COOKIE_NAME = 'oauth_state';

export const OAUTH_PROVIDER_ACCOUNT_ID_MAX_LENGTH = 255;
export const OAUTH_PROVIDER_EMAIL_MAX_LENGTH = 255;
export const OAUTH_STATE_SECRET_MIN_LENGTH = 32;
export const OAUTH_STATE_TTL_SECONDS = 600;
export const OAUTH_EXCHANGE_CODE_TTL_MS = 60_000;
export const OAUTH_EXCHANGE_CODE_MAX_LENGTH = 128;

export const OAUTH_PKCE_METHOD_S256 = 'S256';
export const OAUTH_STATE_BYTES = 32;
export const OAUTH_CODE_VERIFIER_BYTES = 32;
export const OAUTH_EXCHANGE_CODE_BYTES = 32;
export const OAUTH_HTTP_TIMEOUT_MS = 10_000;
export const OAUTH_STATE_JWT_TOKEN_TYPE = 'oauth_state';

export const OAUTH_START_QUERY_PARAM = {
  REDIRECT_URI: 'redirect_uri',
} as const;

export const OAUTH_CALLBACK_QUERY_PARAM = {
  CODE: 'code',
  INTENT: 'intent',
  PROVIDER: 'provider',
  STATUS: 'status',
  ERROR_CODE: 'errorCode',
} as const;

export const OAUTH_CALLBACK_STATUS = {
  LINKED: 'linked',
  ERROR: 'error',
} as const;

export const GOOGLE_AUTHORIZE_URL =
  'https://accounts.google.com/o/oauth2/v2/auth';
export const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
export const GOOGLE_USERINFO_URL =
  'https://openidconnect.googleapis.com/v1/userinfo';
export const GOOGLE_OAUTH_SCOPES = ['openid', 'email', 'profile'] as const;
export const GOOGLE_RESPONSE_TYPE_CODE = 'code';
export const GOOGLE_GRANT_TYPE_AUTHORIZATION_CODE = 'authorization_code';
export const GOOGLE_PROMPT_SELECT_ACCOUNT = 'select_account';

export const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
export const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
export const GITHUB_USER_URL = 'https://api.github.com/user';
export const GITHUB_USER_EMAILS_URL = 'https://api.github.com/user/emails';
export const GITHUB_OAUTH_SCOPES = ['read:user', 'user:email'] as const;
export const GITHUB_API_ACCEPT_HEADER = 'application/vnd.github+json';
export const GITHUB_JSON_ACCEPT_HEADER = 'application/json';
export const GITHUB_USER_AGENT = 'nest-base';
export const GITHUB_NOREPLY_EMAIL_SUFFIX = '@users.noreply.github.com';
