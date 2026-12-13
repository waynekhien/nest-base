import { Injectable } from '@nestjs/common';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import type { OAuthProvider } from '../../common/enum/oauth-provider.enum.js';
import { ServerException } from '../../common/exception/server.exception.js';
import type { OAuthProviderClient } from '../../common/interface/oauth-provider-client.interface.js';
import { GitHubOAuthClient } from './github-oauth.client.js';
import { GoogleOAuthClient } from './google-oauth.client.js';

@Injectable()
export class OAuthProviderService {
  private readonly clients: ReadonlyMap<OAuthProvider, OAuthProviderClient>;

  constructor(
    googleOAuthClient: GoogleOAuthClient,
    gitHubOAuthClient: GitHubOAuthClient,
  ) {
    this.clients = new Map<OAuthProvider, OAuthProviderClient>([
      [googleOAuthClient.provider, googleOAuthClient],
      [gitHubOAuthClient.provider, gitHubOAuthClient],
    ]);
  }

  getEnabledProviders(): OAuthProvider[] {
    return [...this.clients.values()]
      .filter((client) => client.isConfigured())
      .map((client) => client.provider)
      .sort();
  }

  isProviderConfigured(provider: OAuthProvider): boolean {
    const client = this.clients.get(provider);
    return client !== undefined && client.isConfigured();
  }

  getConfiguredClient(provider: OAuthProvider): OAuthProviderClient {
    const client = this.clients.get(provider);

    if (client === undefined || !client.isConfigured()) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_NOT_CONFIGURED,
      );
    }

    return client;
  }
}
