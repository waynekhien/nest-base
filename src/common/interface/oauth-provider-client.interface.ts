import type { OAuthProvider } from '../enum/oauth-provider.enum.js';
import type { OAuthUserProfile } from './oauth-user-profile.interface.js';

export interface OAuthAuthorizationUrlParams {
  state: string;
  codeChallenge: string;
}

export interface OAuthCodeExchangeParams {
  code: string;
  codeVerifier: string;
}

export interface OAuthProviderClient {
  readonly provider: OAuthProvider;
  isConfigured(): boolean;
  buildAuthorizationUrl(params: OAuthAuthorizationUrlParams): string;
  exchangeCodeForProfile(
    params: OAuthCodeExchangeParams,
  ): Promise<OAuthUserProfile>;
}
