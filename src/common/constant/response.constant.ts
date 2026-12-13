import type { TranslationKey } from '../i18n/i18n.type.js';

export const DEFAULT_SUCCESS_MESSAGE_KEY: TranslationKey =
  'response.defaultSuccess';

export const RESPONSE_MESSAGE = {
  AUTH_REGISTER_SUCCESS: 'response.authRegisterSuccess',
  AUTH_LOGIN_SUCCESS: 'response.authLoginSuccess',
  AUTH_REFRESH_SUCCESS: 'response.authRefreshSuccess',
  AUTH_UPDATE_PROFILE_SUCCESS: 'response.authUpdateProfileSuccess',
  AUTH_SET_PASSWORD_SUCCESS: 'response.authSetPasswordSuccess',
  OAUTH_LINK_INIT_SUCCESS: 'response.oauthLinkInitSuccess',
  USER_CREATE_SUCCESS: 'response.userCreateSuccess',
  USER_UPDATE_SUCCESS: 'response.userUpdateSuccess',
  ROLE_CREATE_SUCCESS: 'response.roleCreateSuccess',
  ROLE_UPDATE_SUCCESS: 'response.roleUpdateSuccess',
} as const satisfies Record<string, TranslationKey>;
