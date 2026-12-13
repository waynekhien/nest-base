import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Cron } from '@nestjs/schedule';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'node:crypto';
import {
  DataSource,
  type EntityManager,
  IsNull,
  LessThan,
  Repository,
} from 'typeorm';
import {
  DUMMY_BCRYPT_HASH,
  JWT_TOKEN_TYPE,
} from '../../common/constant/auth.constant.js';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import { REFRESH_TOKEN_CLEANUP_CRON } from '../../common/constant/security.constant.js';
import { TOKEN_VERSION_INCREMENT } from '../../common/constant/user.constant.js';
import { UserResponseDto } from '../../common/dto/user-response.dto.js';
import { RefreshToken } from '../../common/entity/refresh-token.entity.js';
import { User } from '../../common/entity/user.entity.js';
import { ServerException } from '../../common/exception/server.exception.js';
import type { JwtAccessPayload } from '../../common/interface/jwt-access-payload.interface.js';
import type { JwtRefreshPayload } from '../../common/interface/jwt-refresh-payload.interface.js';
import type { VerifiedRefreshToken } from '../../common/interface/verified-refresh-token.interface.js';
import { hashToken } from '../../common/util/hash-token.util.js';
import { mapUserToResponseDto } from '../../common/util/map-user-to-response.util.js';
import { verifyPassword } from '../../common/util/verify-password.util.js';
import { verifyTokenHash } from '../../common/util/verify-token-hash.util.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { UserService } from '../user/user.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SetPasswordDto } from './dto/set-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

const MILLISECONDS_PER_SECOND = 1000;

interface DecodedTokenExpiry {
  exp?: unknown;
}

interface IssuedTokenPair {
  tokenId: string;
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export interface RefreshedSessionResult {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export interface LoginSessionResult extends RefreshedSessionResult {
  user: UserResponseDto;
}

type RefreshTransactionOutcome =
  | { status: 'success'; session: RefreshedSessionResult }
  | { status: 'invalid' }
  | { status: 'deactivated' }
  | { status: 'reuse_detected'; userId: string };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly userService: UserService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig, true>,
    @InjectRepository(RefreshToken)
    private readonly refreshTokenRepository: Repository<RefreshToken>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
  ) {}

  async register(registerDto: RegisterDto): Promise<UserResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const savedUser = await this.userService.createRegisteredUser(
        manager,
        registerDto,
      );

      return mapUserToResponseDto(savedUser);
    });
  }

  async login(loginDto: LoginDto): Promise<LoginSessionResult> {
    const user = await this.userService.findByEmailForAuth(loginDto.email);

    if (!user || user.password === null) {
      await verifyPassword(loginDto.password, DUMMY_BCRYPT_HASH);
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_CREDENTIALS,
      );
    }

    const isPasswordValid = await verifyPassword(
      loginDto.password,
      user.password,
    );

    if (!isPasswordValid) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_CREDENTIALS,
      );
    }

    // Kiểm tra trạng thái khóa sau khi đã xác thực mật khẩu để tránh lộ trạng thái tài khoản
    if (!user.isActive) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_DEACTIVATED);
    }

    return this.issueSessionForUser(this.refreshTokenRepository.manager, user);
  }

  async issueSessionForUser(
    manager: EntityManager,
    user: User,
  ): Promise<LoginSessionResult> {
    const tokens = await this.issueTokenPair(manager, user);

    return {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      refreshTokenExpiresAt: tokens.refreshTokenExpiresAt,
      user: mapUserToResponseDto(user),
    };
  }

  async refreshTokens(
    verifiedToken: VerifiedRefreshToken,
  ): Promise<RefreshedSessionResult> {
    const outcome = await this.executeRefreshRotation(verifiedToken);

    if (outcome.status === 'reuse_detected') {
      await this.revokeAllUserTokens(outcome.userId);
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_REFRESH_TOKEN,
      );
    }

    if (outcome.status === 'invalid') {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_REFRESH_TOKEN,
      );
    }

    if (outcome.status === 'deactivated') {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_DEACTIVATED);
    }

    return outcome.session;
  }

  async logout(verifiedToken: VerifiedRefreshToken): Promise<void> {
    const tokenRecord = await this.refreshTokenRepository.findOne({
      where: { id: verifiedToken.tokenId },
    });

    if (
      !tokenRecord ||
      tokenRecord.userId !== verifiedToken.userId ||
      !verifyTokenHash(verifiedToken.refreshToken, tokenRecord.tokenHash)
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_REFRESH_TOKEN,
      );
    }

    await this.refreshTokenRepository.update(
      { id: tokenRecord.id, userId: verifiedToken.userId, revokedAt: IsNull() },
      { revokedAt: new Date() },
    );
  }

  async logoutAll(userId: string): Promise<void> {
    await this.revokeAllUserTokens(userId);
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<void> {
    const user = await this.userService.findByIdForAuth(userId);

    if (!user) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.UNAUTHORIZED);
    }

    if (user.password === null) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.PASSWORD_NOT_SET);
    }

    const isCurrentPasswordValid = await verifyPassword(
      changePasswordDto.currentPassword,
      user.password,
    );

    if (!isCurrentPasswordValid) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INVALID_CURRENT_PASSWORD,
      );
    }

    if (changePasswordDto.newPassword === changePasswordDto.currentPassword) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.PASSWORD_UNCHANGED,
      );
    }

    await this.userService.updatePasswordAndRevokeTokens(
      userId,
      changePasswordDto.newPassword,
    );
  }

  async setPassword(
    userId: string,
    setPasswordDto: SetPasswordDto,
  ): Promise<UserResponseDto> {
    return this.userService.setInitialPassword(
      userId,
      setPasswordDto.newPassword,
    );
  }

  async updateProfile(
    userId: string,
    updateProfileDto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    return this.userService.updateOwnProfile(userId, updateProfileDto);
  }

  @Cron(REFRESH_TOKEN_CLEANUP_CRON)
  async cleanupExpiredRefreshTokens(): Promise<number> {
    const deleteResult = await this.refreshTokenRepository.delete({
      expiresAt: LessThan(new Date()),
    });
    const deletedCount = deleteResult.affected ?? 0;

    if (deletedCount > 0) {
      this.logger.log(
        `Cleaned up ${deletedCount} expired refresh token record(s)`,
      );
    }

    return deletedCount;
  }

  private async executeRefreshRotation(
    verifiedToken: VerifiedRefreshToken,
  ): Promise<RefreshTransactionOutcome> {
    return this.dataSource.transaction(async (manager) => {
      const tokenRecord = await manager.findOne(RefreshToken, {
        where: { id: verifiedToken.tokenId },
        lock: { mode: 'pessimistic_write' },
      });

      if (
        !tokenRecord ||
        tokenRecord.userId !== verifiedToken.userId ||
        !verifyTokenHash(verifiedToken.refreshToken, tokenRecord.tokenHash)
      ) {
        return { status: 'invalid' };
      }

      const user = await manager.findOne(User, {
        where: { id: tokenRecord.userId },
      });

      if (!user) {
        return { status: 'invalid' };
      }

      if (!user.isActive) {
        if (tokenRecord.revokedAt === null) {
          tokenRecord.revokedAt = new Date();
          await manager.save(RefreshToken, tokenRecord);
        }

        return { status: 'deactivated' };
      }

      if (tokenRecord.revokedAt !== null) {
        if (tokenRecord.replacedByTokenId !== null) {
          return { status: 'reuse_detected', userId: tokenRecord.userId };
        }

        return { status: 'invalid' };
      }

      if (tokenRecord.expiresAt.getTime() <= Date.now()) {
        return { status: 'invalid' };
      }

      const issuedTokens = await this.issueTokenPair(manager, user);

      tokenRecord.revokedAt = new Date();
      tokenRecord.replacedByTokenId = issuedTokens.tokenId;
      await manager.save(RefreshToken, tokenRecord);

      return {
        status: 'success',
        session: {
          accessToken: issuedTokens.accessToken,
          refreshToken: issuedTokens.refreshToken,
          refreshTokenExpiresAt: issuedTokens.refreshTokenExpiresAt,
        },
      };
    });
  }

  private async issueTokenPair(
    manager: EntityManager,
    user: User,
  ): Promise<IssuedTokenPair> {
    const tokenId = randomUUID();
    const accessPayload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      tokenVersion: user.tokenVersion,
      tokenType: JWT_TOKEN_TYPE.ACCESS,
    };
    const refreshPayload: JwtRefreshPayload = {
      sub: user.id,
      email: user.email,
      jti: tokenId,
      tokenType: JWT_TOKEN_TYPE.REFRESH,
    };

    const refreshSecret = this.configService.get('JWT_REFRESH_SECRET', {
      infer: true,
    });
    const refreshExpiresIn = this.configService.get('JWT_REFRESH_EXPIRES_IN', {
      infer: true,
    });

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(accessPayload),
      this.jwtService.signAsync(refreshPayload, {
        secret: refreshSecret,
        expiresIn: refreshExpiresIn,
      }),
    ]);

    const expiresAt = this.extractTokenExpirationDate(refreshToken);
    const refreshTokenEntity = manager.create(RefreshToken, {
      id: tokenId,
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt,
      revokedAt: null,
      replacedByTokenId: null,
    });
    await manager.save(RefreshToken, refreshTokenEntity);

    return {
      tokenId,
      accessToken,
      refreshToken,
      refreshTokenExpiresAt: expiresAt,
    };
  }

  private async revokeAllUserTokens(userId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.increment(
        User,
        { id: userId },
        'tokenVersion',
        TOKEN_VERSION_INCREMENT,
      );
      await manager.update(
        RefreshToken,
        { userId, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    });
  }

  private extractTokenExpirationDate(token: string): Date {
    const decoded: unknown = this.jwtService.decode<DecodedTokenExpiry>(token);

    if (
      typeof decoded !== 'object' ||
      decoded === null ||
      !('exp' in decoded) ||
      typeof decoded.exp !== 'number'
    ) {
      this.logger.error('Failed to extract refresh token expiration');
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.INTERNAL_SERVER_ERROR,
      );
    }

    return new Date(decoded.exp * MILLISECONDS_PER_SECOND);
  }
}
