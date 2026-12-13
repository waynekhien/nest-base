import { Injectable, type PipeTransform } from '@nestjs/common';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import { OAuthProvider } from '../enum/oauth-provider.enum.js';
import { ServerException } from '../exception/server.exception.js';

const SUPPORTED_OAUTH_PROVIDERS = new Set<string>(Object.values(OAuthProvider));

function isOAuthProvider(value: string): value is OAuthProvider {
  return SUPPORTED_OAUTH_PROVIDERS.has(value);
}

@Injectable()
export class ParseOAuthProviderPipe implements PipeTransform<
  string,
  OAuthProvider
> {
  transform(value: string): OAuthProvider {
    const normalizedProvider = value.trim().toLowerCase();

    if (!isOAuthProvider(normalizedProvider)) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_UNSUPPORTED_PROVIDER,
      );
    }

    return normalizedProvider;
  }
}
