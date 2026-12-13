import { isUUID } from 'class-validator';
import { OAUTH_STATE_JWT_TOKEN_TYPE } from '../constant/oauth.constant.js';
import { OAuthIntent } from '../enum/oauth-intent.enum.js';
import { OAuthProvider } from '../enum/oauth-provider.enum.js';
import type { OAuthStatePayload } from '../interface/oauth-state-payload.interface.js';

const SUPPORTED_INTENTS = new Set<string>(Object.values(OAuthIntent));
const SUPPORTED_PROVIDERS = new Set<string>(Object.values(OAuthProvider));

function isOAuthIntent(value: unknown): value is OAuthIntent {
  return typeof value === 'string' && SUPPORTED_INTENTS.has(value);
}

function isOAuthProvider(value: unknown): value is OAuthProvider {
  return typeof value === 'string' && SUPPORTED_PROVIDERS.has(value);
}

export function isOAuthStatePayload(
  payload: unknown,
): payload is OAuthStatePayload {
  if (typeof payload !== 'object' || payload === null) {
    return false;
  }

  if (
    !('state' in payload) ||
    !('codeVerifier' in payload) ||
    !('intent' in payload) ||
    !('provider' in payload) ||
    !('tokenType' in payload)
  ) {
    return false;
  }

  if (
    typeof payload.state !== 'string' ||
    payload.state.length === 0 ||
    typeof payload.codeVerifier !== 'string' ||
    payload.codeVerifier.length === 0 ||
    !isOAuthIntent(payload.intent) ||
    !isOAuthProvider(payload.provider) ||
    payload.tokenType !== OAUTH_STATE_JWT_TOKEN_TYPE
  ) {
    return false;
  }

  if (
    'frontendCallbackUrl' in payload &&
    payload.frontendCallbackUrl !== undefined &&
    (typeof payload.frontendCallbackUrl !== 'string' ||
      payload.frontendCallbackUrl.trim().length === 0)
  ) {
    return false;
  }

  const userId = 'userId' in payload ? payload.userId : undefined;

  if (payload.intent === OAuthIntent.LINK) {
    return typeof userId === 'string' && isUUID(userId);
  }

  return userId === undefined;
}
