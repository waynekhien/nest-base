import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Cron } from '@nestjs/schedule';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, Repository } from 'typeorm';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import {
  OAUTH_CODE_VERIFIER_BYTES,
  OAUTH_EXCHANGE_CODE_BYTES,
  OAUTH_EXCHANGE_CODE_TTL_MS,
  OAUTH_STATE_BYTES,
  OAUTH_STATE_JWT_TOKEN_TYPE,
  OAUTH_STATE_TTL_SECONDS,
} from '../../common/constant/oauth.constant.js';
import { OAUTH_EXCHANGE_CODE_CLEANUP_CRON } from '../../common/constant/security.constant.js';
import { OAuthAccount } from '../../common/entity/oauth-account.entity.js';
import { OAuthExchangeCode } from '../../common/entity/oauth-exchange-code.entity.js';
import { User } from '../../common/entity/user.entity.js';
import { OAuthIntent } from '../../common/enum/oauth-intent.enum.js';
import type { OAuthProvider } from '../../common/enum/oauth-provider.enum.js';
import { ServerException } from '../../common/exception/server.exception.js';
import type { OAuthStatePayload } from '../../common/interface/oauth-state-payload.interface.js';
import type { OAuthUserProfile } from '../../common/interface/oauth-user-profile.interface.js';
import { hashToken } from '../../common/util/hash-token.util.js';
import { isOAuthStatePayload } from '../../common/util/is-oauth-state-payload.util.js';
import { isUniqueViolation } from '../../common/util/is-unique-violation.util.js';
import {
  derivePkceCodeChallenge,
  generateRandomBase64UrlToken,
  isSafeEqualString,
} from '../../common/util/oauth-pkce.util.js';
import {
  buildOAuthLinkSuccessRedirectUrl,
  buildOAuthLoginRedirectUrl,
} from '../../common/util/oauth-redirect-url.util.js';
import {
  type OAuthFrontendCallbackCandidates,
  parseOAuthFrontendCallbackUrls,
  resolveAllowedOAuthFrontendCallbackUrl,
} from '../../common/util/parse-oauth-callback-urls.util.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { UserService } from '../user/user.service.js';
import { AuthService, type LoginSessionResult } from './auth.service.js';
import type { ConnectedOAuthAccountResponseDto } from './dto/connected-oauth-account-response.dto.js';
import type { OAuthProvidersResponseDto } from './dto/oauth-providers-response.dto.js';
import { OAuthProviderService } from './oauth-provider.service.js';

export interface OAuthAuthorizationInitResult {
  authorizationUrl: string;
  signedStateToken: string;
}

export interface OAuthCallbackInput {
  provider: OAuthProvider;
  signedStateToken: string | null;
  code?: string;
  state?: string;
  error?: string;
  onIntentResolved?: (intent: OAuthIntent) => void;
  onFrontendCallbackResolved?: (frontendCallbackUrl: string) => void;
}

type ExchangeTransactionOutcome =
  | { status: 'success'; session: LoginSessionResult }
  | { status: 'invalid' }
  | { status: 'deactivated' };

@Injectable()
export class OAuthService {
  private readonly logger = new Logger(OAuthService.name);

  constructor(
    private readonly oauthProviderService: OAuthProviderService,
    private readonly authService: AuthService,
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
    @InjectRepository(OAuthAccount)
    private readonly oauthAccountRepository: Repository<OAuthAccount>,
    @InjectRepository(OAuthExchangeCode)
    private readonly oauthExchangeCodeRepository: Repository<OAuthExchangeCode>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  getEnabledProviders(): OAuthProvidersResponseDto {
    return {
      providers: this.oauthProviderService.getEnabledProviders(),
    };
  }

  async getConnectedAccounts(
    userId: string,
  ): Promise<ConnectedOAuthAccountResponseDto[]> {
    const accounts = await this.oauthAccountRepository.find({
      where: { userId },
      order: { provider: 'ASC' },
    });

    return accounts.map((account) => ({
      provider: account.provider,
      email: account.providerEmail,
      connectedAt: account.createdAt,
    }));
  }

  tryResolveFrontendCallbackUrl(
    candidates?: OAuthFrontendCallbackCandidates,
  ): string | undefined {
    const allowedUrls = this.getAllowedFrontendCallbackUrls();

    if (allowedUrls.length === 0) {
      return undefined;
    }

    return resolveAllowedOAuthFrontendCallbackUrl(allowedUrls, candidates);
  }

  async createLoginAuthorization(
    provider: OAuthProvider,
    callbackCandidates?: OAuthFrontendCallbackCandidates,
  ): Promise<OAuthAuthorizationInitResult> {
    return this.createAuthorization(
      provider,
      OAuthIntent.LOGIN,
      undefined,
      callbackCandidates,
    );
  }

  async initAccountLink(
    userId: string,
    provider: OAuthProvider,
    callbackCandidates?: OAuthFrontendCallbackCandidates,
  ): Promise<OAuthAuthorizationInitResult> {
    this.oauthProviderService.getConfiguredClient(provider);

    const isAlreadyLinked = await this.oauthAccountRepository.exists({
      where: { userId, provider },
    });

    if (isAlreadyLinked) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_ALREADY_LINKED,
      );
    }

    return this.createAuthorization(
      provider,
      OAuthIntent.LINK,
      userId,
      callbackCandidates,
    );
  }

  async unlinkAccount(userId: string, provider: OAuthProvider): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_NOT_FOUND);
      }

      const linkedAccounts = await manager.find(OAuthAccount, {
        where: { userId },
      });
      const targetAccount = linkedAccounts.find(
        (account) => account.provider === provider,
      );

      if (!targetAccount) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_ACCOUNT_NOT_LINKED,
        );
      }

      // Chống tự khóa tài khoản: yêu cầu còn mật khẩu hoặc ít nhất 1 provider khác
      if (!user.hasPassword && linkedAccounts.length <= 1) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_CANNOT_UNLINK_LAST_METHOD,
        );
      }

      await manager.delete(OAuthAccount, { id: targetAccount.id });
    });
  }

  async handleCallback(input: OAuthCallbackInput): Promise<string> {
    const allowedFrontendCallbackUrls = this.requireAllowedFrontendCallbackUrls();
    const statePayload = await this.verifyOAuthState(
      input.signedStateToken,
      input.state,
      input.provider,
    );

    const frontendCallbackUrl = resolveAllowedOAuthFrontendCallbackUrl(
      allowedFrontendCallbackUrls,
      { requestedUrl: statePayload.frontendCallbackUrl },
    );

    input.onFrontendCallbackResolved?.(frontendCallbackUrl);
    input.onIntentResolved?.(statePayload.intent);

    if (input.error !== undefined && input.error.trim().length > 0) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_ACCESS_DENIED,
      );
    }

    const authorizationCode = input.code?.trim();

    if (!authorizationCode) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_INVALID_STATE,
      );
    }

    const client = this.oauthProviderService.getConfiguredClient(
      input.provider,
    );
    const profile = await client.exchangeCodeForProfile({
      code: authorizationCode,
      codeVerifier: statePayload.codeVerifier,
    });

    if (statePayload.intent === OAuthIntent.LOGIN) {
      const exchangeCode = await this.resolveLoginAndIssueExchangeCode(profile);
      return buildOAuthLoginRedirectUrl(
        frontendCallbackUrl,
        profile.provider,
        exchangeCode,
      );
    }

    if (statePayload.userId === undefined) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_INVALID_STATE,
      );
    }

    await this.linkAccountForUser(statePayload.userId, profile);

    return buildOAuthLinkSuccessRedirectUrl(
      frontendCallbackUrl,
      profile.provider,
    );
  }

  async exchangeCodeForSession(code: string): Promise<LoginSessionResult> {
    const codeHash = hashToken(code);

    const outcome = await this.dataSource.transaction<ExchangeTransactionOutcome>(
      async (manager) => {
        const codeRecord = await manager.findOne(OAuthExchangeCode, {
          where: { codeHash },
          lock: { mode: 'pessimistic_write' },
        });

        if (
          !codeRecord ||
          codeRecord.consumedAt !== null ||
          codeRecord.expiresAt.getTime() <= Date.now()
        ) {
          return { status: 'invalid' };
        }

        codeRecord.consumedAt = new Date();
        await manager.save(OAuthExchangeCode, codeRecord);

        const user = await manager.findOne(User, {
          where: { id: codeRecord.userId },
          relations: { roles: { permissions: true } },
        });

        if (!user) {
          return { status: 'invalid' };
        }

        if (!user.isActive) {
          return { status: 'deactivated' };
        }

        const session = await this.authService.issueSessionForUser(
          manager,
          user,
        );

        return { status: 'success', session };
      },
    );

    if (outcome.status === 'invalid') {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_OAUTH_EXCHANGE_CODE,
      );
    }

    if (outcome.status === 'deactivated') {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_DEACTIVATED);
    }

    return outcome.session;
  }

  @Cron(OAUTH_EXCHANGE_CODE_CLEANUP_CRON)
  async cleanupExpiredExchangeCodes(): Promise<number> {
    const deleteResult = await this.oauthExchangeCodeRepository
      .createQueryBuilder()
      .delete()
      .from(OAuthExchangeCode)
      .where('"expiresAt" < :now OR "consumedAt" IS NOT NULL', {
        now: new Date(),
      })
      .execute();
    const deletedCount = deleteResult.affected ?? 0;

    if (deletedCount > 0) {
      this.logger.log(
        `Cleaned up ${deletedCount} expired or consumed OAuth exchange code(s)`,
      );
    }

    return deletedCount;
  }

  private async createAuthorization(
    provider: OAuthProvider,
    intent: OAuthIntent,
    userId?: string,
    callbackCandidates?: OAuthFrontendCallbackCandidates,
  ): Promise<OAuthAuthorizationInitResult> {
    const client = this.oauthProviderService.getConfiguredClient(provider);
    const stateSecret = this.requireStateSecret();
    const allowedFrontendCallbackUrls = this.requireAllowedFrontendCallbackUrls();
    const frontendCallbackUrl = resolveAllowedOAuthFrontendCallbackUrl(
      allowedFrontendCallbackUrls,
      callbackCandidates,
    );

    const state = generateRandomBase64UrlToken(OAUTH_STATE_BYTES);
    const codeVerifier = generateRandomBase64UrlToken(
      OAUTH_CODE_VERIFIER_BYTES,
    );
    const codeChallenge = derivePkceCodeChallenge(codeVerifier);
    const authorizationUrl = client.buildAuthorizationUrl({
      state,
      codeChallenge,
    });

    const payload: OAuthStatePayload = {
      state,
      codeVerifier,
      intent,
      provider,
      frontendCallbackUrl,
      ...(userId !== undefined ? { userId } : {}),
      tokenType: OAUTH_STATE_JWT_TOKEN_TYPE,
    };
    const signedStateToken = await this.jwtService.signAsync(payload, {
      secret: stateSecret,
      expiresIn: OAUTH_STATE_TTL_SECONDS,
    });

    return { authorizationUrl, signedStateToken };
  }

  private async verifyOAuthState(
    signedStateToken: string | null,
    returnedState: string | undefined,
    expectedProvider: OAuthProvider,
  ): Promise<OAuthStatePayload> {
    const normalizedReturnedState = returnedState?.trim();

    if (!signedStateToken || !normalizedReturnedState) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_INVALID_STATE,
      );
    }

    const stateSecret = this.requireStateSecret();
    let decoded: unknown;

    try {
      decoded = await this.jwtService.verifyAsync(signedStateToken, {
        secret: stateSecret,
      });
    } catch (error: unknown) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_INVALID_STATE,
        { cause: error },
      );
    }

    if (
      !isOAuthStatePayload(decoded) ||
      decoded.provider !== expectedProvider ||
      !isSafeEqualString(decoded.state, normalizedReturnedState)
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_INVALID_STATE,
      );
    }

    return decoded;
  }

  private async resolveLoginAndIssueExchangeCode(
    profile: OAuthUserProfile,
  ): Promise<string> {
    return this.dataSource.transaction(async (manager) => {
      const userId = await this.resolveOrCreateLoginUserId(manager, profile);
      const rawExchangeCode = generateRandomBase64UrlToken(
        OAUTH_EXCHANGE_CODE_BYTES,
      );
      const exchangeCodeRecord = manager.create(OAuthExchangeCode, {
        userId,
        provider: profile.provider,
        codeHash: hashToken(rawExchangeCode),
        expiresAt: new Date(Date.now() + OAUTH_EXCHANGE_CODE_TTL_MS),
        consumedAt: null,
      });

      await manager.save(OAuthExchangeCode, exchangeCodeRecord);

      return rawExchangeCode;
    });
  }

  private async linkAccountForUser(
    userId: string,
    profile: OAuthUserProfile,
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id: userId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_INVALID_STATE,
        );
      }

      if (!user.isActive) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.USER_DEACTIVATED,
        );
      }

      const existingByProviderAccount = await manager.findOne(OAuthAccount, {
        where: {
          provider: profile.provider,
          providerAccountId: profile.providerAccountId,
        },
      });

      if (existingByProviderAccount) {
        if (existingByProviderAccount.userId !== user.id) {
          throw ServerException.fromErrorResponse(
            ERROR_RESPONSE.OAUTH_ACCOUNT_ALREADY_LINKED,
          );
        }

        if (
          profile.email !== null &&
          existingByProviderAccount.providerEmail !== profile.email
        ) {
          existingByProviderAccount.providerEmail = profile.email;
          await manager.save(OAuthAccount, existingByProviderAccount);
        }

        return;
      }

      const existingForProvider = await manager.findOne(OAuthAccount, {
        where: { userId: user.id, provider: profile.provider },
      });

      if (existingForProvider) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_PROVIDER_ALREADY_LINKED,
        );
      }

      await this.saveOAuthAccount(manager, {
        userId: user.id,
        provider: profile.provider,
        providerAccountId: profile.providerAccountId,
        providerEmail: profile.email,
      });

      if (
        profile.email !== null &&
        profile.emailVerified &&
        profile.email === user.email &&
        user.emailVerifiedAt === null
      ) {
        await manager.update(
          User,
          { id: user.id },
          { emailVerifiedAt: new Date() },
        );
      }
    });
  }

  private async resolveOrCreateLoginUserId(
    manager: EntityManager,
    profile: OAuthUserProfile,
  ): Promise<string> {
    const existingAccount = await manager.findOne(OAuthAccount, {
      where: {
        provider: profile.provider,
        providerAccountId: profile.providerAccountId,
      },
      relations: { user: true },
    });

    if (existingAccount) {
      if (!existingAccount.user.isActive) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.USER_DEACTIVATED,
        );
      }

      if (
        profile.email !== null &&
        existingAccount.providerEmail !== profile.email
      ) {
        existingAccount.providerEmail = profile.email;
        await manager.save(OAuthAccount, existingAccount);
      }

      return existingAccount.user.id;
    }

    if (profile.email === null || !profile.emailVerified) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_EMAIL_NOT_VERIFIED,
      );
    }

    const existingUser = await manager.findOne(User, {
      where: { email: profile.email },
    });

    if (existingUser) {
      if (!existingUser.isActive) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.USER_DEACTIVATED,
        );
      }

      // Chống OWASP Pre-Account Takeover: không tự động gộp vào tài khoản local chưa xác minh email
      if (existingUser.emailVerifiedAt === null) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_EMAIL_ALREADY_REGISTERED,
        );
      }

      const existingProviderLink = await manager.findOne(OAuthAccount, {
        where: { userId: existingUser.id, provider: profile.provider },
      });

      if (existingProviderLink) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_PROVIDER_ALREADY_LINKED,
        );
      }

      await this.saveOAuthAccount(manager, {
        userId: existingUser.id,
        provider: profile.provider,
        providerAccountId: profile.providerAccountId,
        providerEmail: profile.email,
      });

      return existingUser.id;
    }

    const createdUser = await this.userService.createOAuthUser(manager, {
      email: profile.email,
      name: profile.name,
    });

    await this.saveOAuthAccount(manager, {
      userId: createdUser.id,
      provider: profile.provider,
      providerAccountId: profile.providerAccountId,
      providerEmail: profile.email,
    });

    return createdUser.id;
  }

  private async saveOAuthAccount(
    manager: EntityManager,
    input: {
      userId: string;
      provider: OAuthProvider;
      providerAccountId: string;
      providerEmail: string | null;
    },
  ): Promise<OAuthAccount> {
    const account = manager.create(OAuthAccount, input);

    try {
      return await manager.save(OAuthAccount, account);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.OAUTH_ACCOUNT_ALREADY_LINKED,
          { cause: error },
        );
      }

      throw error;
    }
  }

  private requireStateSecret(): string {
    const stateSecret = this.configService.get('OAUTH_STATE_SECRET', {
      infer: true,
    });

    if (stateSecret === undefined) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_NOT_CONFIGURED,
      );
    }

    return stateSecret;
  }

  private getAllowedFrontendCallbackUrls(): string[] {
    const rawCallbackUrls = this.configService.get(
      'OAUTH_FRONTEND_CALLBACK_URL',
      { infer: true },
    );

    return parseOAuthFrontendCallbackUrls(rawCallbackUrls);
  }

  private requireAllowedFrontendCallbackUrls(): string[] {
    const allowedUrls = this.getAllowedFrontendCallbackUrls();

    if (allowedUrls.length === 0) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.OAUTH_PROVIDER_NOT_CONFIGURED,
      );
    }

    return allowedUrls;
  }
}
