import {
  OAUTH_CALLBACK_QUERY_PARAM,
  OAUTH_CALLBACK_STATUS,
} from '../constant/oauth.constant.js';
import { OAuthIntent } from '../enum/oauth-intent.enum.js';
import type { OAuthProvider } from '../enum/oauth-provider.enum.js';

export function buildOAuthLoginRedirectUrl(
  frontendCallbackUrl: string,
  provider: OAuthProvider,
  code: string,
): string {
  const redirectUrl = new URL(frontendCallbackUrl);
  redirectUrl.searchParams.set(
    OAUTH_CALLBACK_QUERY_PARAM.INTENT,
    OAuthIntent.LOGIN,
  );
  redirectUrl.searchParams.set(OAUTH_CALLBACK_QUERY_PARAM.PROVIDER, provider);
  redirectUrl.searchParams.set(OAUTH_CALLBACK_QUERY_PARAM.CODE, code);

  return redirectUrl.toString();
}

export function buildOAuthLinkSuccessRedirectUrl(
  frontendCallbackUrl: string,
  provider: OAuthProvider,
): string {
  const redirectUrl = new URL(frontendCallbackUrl);
  redirectUrl.searchParams.set(
    OAUTH_CALLBACK_QUERY_PARAM.INTENT,
    OAuthIntent.LINK,
  );
  redirectUrl.searchParams.set(OAUTH_CALLBACK_QUERY_PARAM.PROVIDER, provider);
  redirectUrl.searchParams.set(
    OAUTH_CALLBACK_QUERY_PARAM.STATUS,
    OAUTH_CALLBACK_STATUS.LINKED,
  );

  return redirectUrl.toString();
}

export function buildOAuthErrorRedirectUrl(
  frontendCallbackUrl: string,
  intent: OAuthIntent,
  provider: string | undefined,
  errorCode: string,
): string {
  const redirectUrl = new URL(frontendCallbackUrl);
  redirectUrl.searchParams.set(
    OAUTH_CALLBACK_QUERY_PARAM.STATUS,
    OAUTH_CALLBACK_STATUS.ERROR,
  );
  redirectUrl.searchParams.set(OAUTH_CALLBACK_QUERY_PARAM.INTENT, intent);

  if (provider !== undefined && provider.trim().length > 0) {
    redirectUrl.searchParams.set(
      OAUTH_CALLBACK_QUERY_PARAM.PROVIDER,
      provider.trim().toLowerCase(),
    );
  }

  redirectUrl.searchParams.set(
    OAUTH_CALLBACK_QUERY_PARAM.ERROR_CODE,
    errorCode,
  );

  return redirectUrl.toString();
}
