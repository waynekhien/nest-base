import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { z } from 'zod';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import {
  GITHUB_API_ACCEPT_HEADER,
  GITHUB_AUTHORIZE_URL,
  GITHUB_JSON_ACCEPT_HEADER,
  GITHUB_NOREPLY_EMAIL_SUFFIX,
  GITHUB_OAUTH_SCOPES,
  GITHUB_TOKEN_URL,
  GITHUB_USER_AGENT,
  GITHUB_USER_EMAILS_URL,
  GITHUB_USER_URL,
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

const githubTokenSuccessSchema = z.object({
  access_token: z.string().min(1),
});

const githubTokenErrorSchema = z.object({
  error: z.string().min(1),
  error_description: z.string().optional(),
});

const githubUserSchema = z.object({
  id: z.number().int().positive(),
  login: z.string().trim().min(1),
  name: z.string().nullable().optional(),
  email: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
});

const githubUserEmailSchema = z.object({
  email: z.string().trim().min(1),
  primary: z.boolean(),
  verified: z.boolean(),
});

const githubUserEmailsSchema = z.array(githubUserEmailSchema);

type GitHubUserEmail = z.infer<typeof githubUserEmailSchema>;

interface ResolvedGitHubEmail {
  email: string | null;
  emailVerified: boolean;
}

function resolveVerifiedGitHubEmail(
  emails: readonly GitHubUserEmail[],
): ResolvedGitHubEmail {
  const verifiedEmails = emails.filter((entry) => entry.verified);

  if (verifiedEmails.length === 0) {
    return { email: null, emailVerified: false };
  }

  const primaryVerified = verifiedEmails.find((entry) => entry.primary);

  if (primaryVerified) {
    return {
      email: primaryVerified.email.toLowerCase(),
      emailVerified: true,
    };
  }

  const nonNoreplyVerified = verifiedEmails.find(
    (entry) => !entry.email.toLowerCase().endsWith(GITHUB_NOREPLY_EMAIL_SUFFIX),
  );
  const selected = nonNoreplyVerified ?? verifiedEmails[0];

  return {
    email: selected.email.toLowerCase(),
    emailVerified: true,
  };
}

function resolveGitHubDisplayName(
  rawName: string | null | undefined,
  login: string,
): string {
  const trimmedName = rawName?.trim();

  if (trimmedName && trimmedName.length > 0) {
    return trimmedName.slice(0, NAME_MAX_LENGTH);
  }

  return login.slice(0, NAME_MAX_LENGTH);
}

@Injectable()
export class GitHubOAuthClient implements OAuthProviderClient {
  public readonly provider = OAuthProvider.GITHUB;
  private readonly logger = new Logger(GitHubOAuthClient.name);
  private readonly credentials: OAuthProviderCredentials | null;

  constructor(configService: ConfigService<EnvConfig, true>) {
    const clientId = configService.get('GITHUB_CLIENT_ID', { infer: true });
    const clientSecret = configService.get('GITHUB_CLIENT_SECRET', {
      infer: true,
    });
    const callbackUrl = configService.get('GITHUB_CALLBACK_URL', {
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
    const authorizeUrl = new URL(GITHUB_AUTHORIZE_URL);

    authorizeUrl.searchParams.set('client_id', credentials.clientId);
    authorizeUrl.searchParams.set('redirect_uri', credentials.callbackUrl);
    authorizeUrl.searchParams.set('scope', GITHUB_OAUTH_SCOPES.join(' '));
    authorizeUrl.searchParams.set('state', params.state);
    authorizeUrl.searchParams.set('code_challenge', params.codeChallenge);
    authorizeUrl.searchParams.set(
      'code_challenge_method',
      OAUTH_PKCE_METHOD_S256,
    );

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
      redirect_uri: credentials.callbackUrl,
      code_verifier: params.codeVerifier,
    });

    const payload = await this.fetchJson(GITHUB_TOKEN_URL, {
      method: 'POST',
      headers: {
        'Content-Type': FORM_URL_ENCODED_CONTENT_TYPE,
        Accept: GITHUB_JSON_ACCEPT_HEADER,
      },
      body: body.toString(),
    });

    // GitHub có thể trả HTTP 200 kèm payload { error: 'bad_verification_code', ... }
    const parsedError = githubTokenErrorSchema.safeParse(payload);

    if (parsedError.success) {
      this.logger.error(
        `GitHub OAuth token exchange returned error: ${parsedError.data.error}`,
      );
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
      );
    }

    const parsedSuccess = githubTokenSuccessSchema.safeParse(payload);

    if (!parsedSuccess.success) {
      this.logger.error('Invalid GitHub token exchange payload shape');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
      );
    }

    return parsedSuccess.data.access_token;
  }

  private async fetchUserProfile(
    accessToken: string,
  ): Promise<OAuthUserProfile> {
    const apiHeaders = {
      Authorization: `Bearer ${accessToken}`,
      Accept: GITHUB_API_ACCEPT_HEADER,
      'User-Agent': GITHUB_USER_AGENT,
    };

    const [userPayload, emailsPayload] = await Promise.all([
      this.fetchJson(GITHUB_USER_URL, { method: 'GET', headers: apiHeaders }),
      this.fetchJson(GITHUB_USER_EMAILS_URL, {
        method: 'GET',
        headers: apiHeaders,
      }),
    ]);

    const parsedUser = githubUserSchema.safeParse(userPayload);

    if (!parsedUser.success) {
      this.logger.error('Invalid GitHub user payload shape');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
      );
    }

    const parsedEmails = githubUserEmailsSchema.safeParse(emailsPayload);

    if (!parsedEmails.success) {
      this.logger.error('Invalid GitHub user emails payload shape');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
      );
    }

    const resolvedEmail = resolveVerifiedGitHubEmail(parsedEmails.data);
    const avatarUrl = parsedUser.data.avatar_url?.trim() || null;

    return {
      provider: this.provider,
      providerAccountId: String(parsedUser.data.id),
      email: resolvedEmail.email,
      emailVerified: resolvedEmail.emailVerified,
      name: resolveGitHubDisplayName(
        parsedUser.data.name,
        parsedUser.data.login,
      ),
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
          `GitHub OAuth upstream request failed with status ${response.status}`,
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

      this.logger.error('GitHub OAuth upstream request threw an error');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ERROR,
        { cause: error },
      );
    }
  }
}
