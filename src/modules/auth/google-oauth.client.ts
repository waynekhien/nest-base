import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import {
  GOOGLE_AUTHORIZE_URL,
  GOOGLE_GRANT_TYPE_AUTHORIZATION_CODE,
  GOOGLE_OAUTH_SCOPES,
  GOOGLE_PROMPT_SELECT_ACCOUNT,
  GOOGLE_RESPONSE_TYPE_CODE,
  GOOGLE_TOKEN_URL,
  GOOGLE_USERINFO_URL,
  OAUTH_HTTP_TIMEOUT_MS,
  OAUTH_PKCE_METHOD_S256,
} from '../../common/constant/oauth.constant.js';
import { NAME_MAX_LENGTH } from '../../common/constant/user.constant.js';
import { OAuthProvider } from '../../common/enum/oauth-provider.enum.js';
import { ServerException } from '../../common/exception/server.exception.js';
import type {
  OAuthAuthorizationUrlParams,
  OAuthCodeExchangeParams,
  OAuthProviderClient,
} from '../../common/interface/oauth-provider-client.interface.js';
import type { OAuthProviderCredentials } from '../../common/interface/oauth-provider-config.interface.js';
import type { OAuthUserProfile } from '../../common/interface/oauth-user-profile.interface.js';
import type { EnvConfig } from '../../config/env.validation.js';

const FORM_URL_ENCODED_CONTENT_TYPE = 'application/x-www-form-urlencoded';
const JSON_ACCEPT_HEADER = 'application/json';

const googleTokenResponseSchema = z.object({
  access_token: z.string().min(1),
});

const googleUserInfoSchema = z.object({
  sub: z.string().trim().min(1),
  email: z.string().trim().min(1).optional(),
  email_verified: z.boolean().optional(),
  name: z.string().optional(),
  picture: z.string().optional(),
});

function resolveGoogleDisplayName(
  rawName: string | undefined,
  email: string | null,
  fallbackSubject: string,
): string {
  const trimmedName = rawName?.trim();

  if (trimmedName && trimmedName.length > 0) {
    return trimmedName.slice(0, NAME_MAX_LENGTH);
  }

  if (email !== null) {
    const emailLocalPart = email.split('@')[0]?.trim();

    if (emailLocalPart && emailLocalPart.length > 0) {
      return emailLocalPart.slice(0, NAME_MAX_LENGTH);
    }
  }

  return fallbackSubject.slice(0, NAME_MAX_LENGTH);
}

@Injectable()
export class GoogleOAuthClient implements OAuthProviderClient {
  public readonly provider = OAuthProvider.GOOGLE;
  private readonly logger = new Logger(GoogleOAuthClient.name);
  private readonly credentials: OAuthProviderCredentials | null;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const clientId = configService.get('GOOGLE_CLIENT_ID', { infer: true });
    const clientSecret = configService.get('GOOGLE_CLIENT_SECRET', {
      infer: true,
    });
    const callbackUrl = configService.get('GOOGLE_CALLBACK_URL', {
      infer: true,
    });

    if (
      clientId !== undefined &&
      clientSecret !== undefined &&
      callbackUrl !== undefined
    ) {
      this.credentials = { clientId, clientSecret, callbackUrl };
      return;
    }

    this.credentials = null;
  }

  isConfigured(): boolean {
    return this.credentials !== null;
  }

  buildAuthorizationUrl(params: OAuthAuthorizationUrlParams): string {
    const credentials = this.requireCredentials();
    const authorizeUrl = new URL(GOOGLE_AUTHORIZE_URL);

    authorizeUrl.searchParams.set('client_id', credentials.clientId);
    authorizeUrl.searchParams.set('redirect_uri', credentials.callbackUrl);
    authorizeUrl.searchParams.set('response_type', GOOGLE_RESPONSE_TYPE_CODE);
    authorizeUrl.searchParams.set('scope', GOOGLE_OAUTH_SCOPES.join(' '));
    authorizeUrl.searchParams.set('state', params.state);
    authorizeUrl.searchParams.set('code_challenge', params.codeChallenge);
    authorizeUrl.searchParams.set(
      'code_challenge_method',
      OAUTH_PKCE_METHOD_S256,
    );
    authorizeUrl.searchParams.set('prompt', GOOGLE_PROMPT_SELECT_ACCOUNT);

    return authorizeUrl.toString();
  }

  async exchangeCodeForProfile(
    params: OAuthCodeExchangeParams,
  ): Promise<OAuthUserProfile> {
    const credentials = this.requireCredentials();
    const accessToken = await this.exchangeCodeForAccessToken(
      credentials,
      params,
    );

    return this.fetchUserProfile(accessToken);
  }

  private requireCredentials(): OAuthProviderCredentials {
    if (this.credentials === null) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_NOT_CONFIGURED,
      );
    }

    return this.credentials;
  }

  private async exchangeCodeForAccessToken(
    credentials: OAuthProviderCredentials,
    params: OAuthCodeExchangeParams,
  ): Promise<string> {
    const body = new URLSearchParams({
      client_id: credentials.clientId,
      client_secret: credentials.clientSecret,
      code: params.code,
      code_verifier: params.codeVerifier,
      grant_type: GOOGLE_GRANT_TYPE_AUTHORIZATION_CODE,
      redirect_uri: credentials.callbackUrl,
    });

    const payload = await this.fetchJson(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': FORM_URL_ENCODED_CONTENT_TYPE,
        Accept: JSON_ACCEPT_HEADER,
      },
      body: body.toString(),
    });

    const parsed = googleTokenResponseSchema.safeParse(payload);

    if (!parsed.success) {
      this.logger.error('Invalid Google token exchange payload shape');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
      );
    }

    return parsed.data.access_token;
  }

  private async fetchUserProfile(
    accessToken: string,
  ): Promise<OAuthUserProfile> {
    const payload = await this.fetchJson(GOOGLE_USERINFO_URL, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: JSON_ACCEPT_HEADER,
      },
    });

    const parsed = googleUserInfoSchema.safeParse(payload);

    if (!parsed.success) {
      this.logger.error('Invalid Google userinfo payload shape');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
      );
    }

    const email = parsed.data.email ? parsed.data.email.toLowerCase() : null;
    const emailVerified = parsed.data.email_verified === true && email !== null;
    const avatarUrl = parsed.data.picture?.trim() || null;

    return {
      provider: this.provider,
      providerAccountId: parsed.data.sub,
      email,
      emailVerified,
      name: resolveGoogleDisplayName(parsed.data.name, email, parsed.data.sub),
      avatarUrl,
    };
  }

  private async fetchJson(url: string, init: RequestInit): Promise<unknown> {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(OAUTH_HTTP_TIMEOUT_MS),
      });

      if (!response.ok) {
        this.logger.error(
          `Google OAuth upstream request failed with status ${response.status}`,
        );
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
        );
      }

      return await response.json();
    } catch (error: unknown) {
      if (error instanceof ServerException) {
        throw error;
      }

      this.logger.error('Google OAuth upstream request threw an error');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
        { cause: error },
      );
    }
  }
}
