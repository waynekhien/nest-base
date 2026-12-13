import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseFilters,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiForbiddenResponse,
  ApiHeader,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AUTH_ROUTE_PATH } from '../../common/constant/auth.constant.js';
import { OAUTH_ROUTE_PATH } from '../../common/constant/oauth.constant.js';
import { RESPONSE_MESSAGE } from '../../common/constant/response.constant.js';
import {
  AUTH_OAUTH_THROTTLE,
  CSRF_HEADER_SWAGGER_NAME,
  CSRF_HEADER_VALUE,
} from '../../common/constant/security.constant.js';
import { ApiSuccessResponse } from '../../common/decorator/api-success-response.decorator.js';
import { Public } from '../../common/decorator/public.decorator.js';
import { RawResponse } from '../../common/decorator/raw-response.decorator.js';
import { ResponseMessage } from '../../common/decorator/response-message.decorator.js';
import { HttpErrorResponseDto } from '../../common/dto/http-error-response.dto.js';
import { OAuthProvider } from '../../common/enum/oauth-provider.enum.js';
import { OAuthCallbackExceptionFilter } from '../../common/filter/oauth-callback-exception.filter.js';
import { CookieCsrfGuard } from '../../common/guard/cookie-csrf.guard.js';
import type { AuthCookieConfig } from '../../common/interface/auth-cookie-config.interface.js';
import type { OAuthStateCookieConfig } from '../../common/interface/oauth-provider-config.interface.js';
import type { RequestWithId } from '../../common/interface/request-with-id.interface.js';
import { ParseOAuthProviderPipe } from '../../common/pipe/parse-oauth-provider.pipe.js';
import {
  resolveAuthCookieConfig,
  setRefreshTokenCookie,
} from '../../common/util/auth-cookie.util.js';
import {
  clearOAuthStateCookie,
  extractOAuthStateFromCookies,
  resolveOAuthStateCookieConfig,
  setOAuthStateCookie,
} from '../../common/util/oauth-state-cookie.util.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { ExchangeOAuthCodeDto } from './dto/exchange-oauth-code.dto.js';
import { LoginResponseDto } from './dto/login-response.dto.js';
import { OAuthService } from './oauth.service.js';

@ApiTags('Auth')
@Controller(`${AUTH_ROUTE_PATH}/${OAUTH_ROUTE_PATH}`)
export class OAuthController {
  private readonly authCookieConfig: AuthCookieConfig;
  private readonly oauthStateCookieConfig: OAuthStateCookieConfig;

  constructor(
    private readonly oauthService: OAuthService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    this.authCookieConfig = resolveAuthCookieConfig(configService);
    this.oauthStateCookieConfig = resolveOAuthStateCookieConfig(configService);
  }

  @Public()
  @Throttle({ default: AUTH_OAUTH_THROTTLE })
  @UseGuards(CookieCsrfGuard)
  @Post('exchange')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_LOGIN_SUCCESS)
  @ApiHeader({
    name: CSRF_HEADER_SWAGGER_NAME,
    required: true,
    description: 'Header bảo vệ CSRF khi cấp HttpOnly Cookie phiên đăng nhập',
    schema: { type: 'string', default: CSRF_HEADER_VALUE },
  })
  @ApiOperation({
    summary:
      'Đổi One-Time Exchange Code OAuth lấy access token và đặt HttpOnly Cookie refresh token',
  })
  @ApiSuccessResponse(LoginResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Mã xác thực OAuth không hợp lệ, đã sử dụng hoặc đã hết hạn',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản bị vô hiệu hóa hoặc vi phạm kiểm tra CSRF',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async exchangeCode(
    @Body() exchangeOAuthCodeDto: ExchangeOAuthCodeDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const session = await this.oauthService.exchangeCodeForSession(
      exchangeOAuthCodeDto.code,
    );
    setRefreshTokenCookie(
      response,
      this.authCookieConfig,
      session.refreshToken,
      session.refreshTokenExpiresAt,
    );

    return {
      accessToken: session.accessToken,
      user: session.user,
    };
  }

  @Public()
  @RawResponse()
  @Throttle({ default: AUTH_OAUTH_THROTTLE })
  @UseFilters(OAuthCallbackExceptionFilter)
  @Get(':provider')
  @ApiOperation({
    summary: 'Khởi tạo luồng đăng nhập / đăng ký OAuth 2.0 (redirect 302)',
  })
  @ApiParam({ name: 'provider', enum: OAuthProvider })
  async startLogin(
    @Param('provider', ParseOAuthProviderPipe) provider: OAuthProvider,
    @Res() response: Response,
  ): Promise<void> {
    const { authorizationUrl, signedStateToken } =
      await this.oauthService.createLoginAuthorization(provider);

    setOAuthStateCookie(
      response,
      this.oauthStateCookieConfig,
      signedStateToken,
    );
    response.redirect(HttpStatus.FOUND, authorizationUrl);
  }

  @Public()
  @RawResponse()
  @Throttle({ default: AUTH_OAUTH_THROTTLE })
  @UseFilters(OAuthCallbackExceptionFilter)
  @Get(':provider/callback')
  @ApiOperation({
    summary:
      'Tiếp nhận callback từ OAuth provider và redirect về Frontend kèm mã đổi phiên hoặc trạng thái',
  })
  @ApiParam({ name: 'provider', enum: OAuthProvider })
  async handleCallback(
    @Param('provider', ParseOAuthProviderPipe) provider: OAuthProvider,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Req() request: Request & RequestWithId,
    @Res() response: Response,
  ): Promise<void> {
    const signedStateToken = extractOAuthStateFromCookies(
      request,
      this.oauthStateCookieConfig.name,
    );

    clearOAuthStateCookie(response, this.oauthStateCookieConfig);

    const redirectUrl = await this.oauthService.handleCallback({
      provider,
      signedStateToken,
      code,
      state,
      error,
      onIntentResolved: (intent) => {
        request.oauthIntent = intent;
      },
    });

    response.redirect(HttpStatus.FOUND, redirectUrl);
  }
}
