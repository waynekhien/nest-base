import type { OAUTH_STATE_JWT_TOKEN_TYPE } from '../constant/oauth.constant.js';
import type { OAuthIntent } from '../enum/oauth-intent.enum.js';
import type { OAuthProvider } from '../enum/oauth-provider.enum.js';

export interface OAuthStatePayload {
  state: string;
  codeVerifier: string;
  intent: OAuthIntent;
  provider: OAuthProvider;
  userId?: string;
  frontendCallbackUrl?: string;
  tokenType: typeof OAUTH_STATE_JWT_TOKEN_TYPE;
}
