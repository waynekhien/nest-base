import {
  Body,
  Controller,
  Delete,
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
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiFoundResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Request, Response } from 'express';
import { AUTH_ROUTE_PATH } from '../../common/constant/auth.constant.js';
import {
  OAUTH_ROUTE_PATH,
  OAUTH_START_QUERY_PARAM,
} from '../../common/constant/oauth.constant.js';
import { RESPONSE_MESSAGE } from '../../common/constant/response.constant.js';
import {
  AUTH_OAUTH_LINK_THROTTLE,
  AUTH_OAUTH_THROTTLE,
  CSRF_HEADER_SWAGGER_NAME,
  CSRF_HEADER_VALUE,
} from '../../common/constant/security.constant.js';
import {
  ApiSuccessArrayResponse,
  ApiSuccessResponse,
} from '../../common/decorator/api-success-response.decorator.js';
import { CurrentUser } from '../../common/decorator/current-user.decorator.js';
import { Public } from '../../common/decorator/public.decorator.js';
import { RawResponse } from '../../common/decorator/raw-response.decorator.js';
import { ResponseMessage } from '../../common/decorator/response-message.decorator.js';
import { HttpErrorResponseDto } from '../../common/dto/http-error-response.dto.js';
import { UserResponseDto } from '../../common/dto/user-response.dto.js';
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
import { extractOAuthCallbackCandidatesFromRequest } from '../../common/util/parse-oauth-callback-urls.util.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { ConnectedOAuthAccountResponseDto } from './dto/connected-oauth-account-response.dto.js';
import { ExchangeOAuthCodeDto } from './dto/exchange-oauth-code.dto.js';
import { LoginResponseDto } from './dto/login-response.dto.js';
import { OAuthLinkInitResponseDto } from './dto/oauth-link-init-response.dto.js';
import { OAuthProvidersResponseDto } from './dto/oauth-providers-response.dto.js';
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
  @Get('providers')
  @ApiOperation({
    summary: 'Lấy danh sách nhà cung cấp OAuth đang được bật trên máy chủ',
  })
  @ApiSuccessResponse(OAuthProvidersResponseDto)
  getEnabledProviders(): OAuthProvidersResponseDto {
    return this.oauthService.getEnabledProviders();
  }

  @Get('accounts')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Lấy danh sách các tài khoản OAuth đang liên kết của người dùng',
  })
  @ApiSuccessArrayResponse(ConnectedOAuthAccountResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  async getConnectedAccounts(
    @CurrentUser() user: UserResponseDto,
  ): Promise<ConnectedOAuthAccountResponseDto[]> {
    return this.oauthService.getConnectedAccounts(user.id);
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
  @ApiQuery({
    name: OAUTH_START_QUERY_PARAM.REDIRECT_URI,
    required: false,
    description:
      'URL callback Frontend tùy chọn (chỉ được chấp nhận nếu khớp allowlist OAUTH_FRONTEND_CALLBACK_URL)',
  })
  @ApiFoundResponse({
    description:
      'Chuyển hướng 302 tới trang ủy quyền của nhà cung cấp OAuth kèm Set-Cookie oauth_state (HttpOnly, SameSite=Lax)',
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async startLogin(
    @Param('provider', ParseOAuthProviderPipe) provider: OAuthProvider,
    @Query(OAUTH_START_QUERY_PARAM.REDIRECT_URI)
    redirectUri: string | undefined,
    @Req() request: Request & RequestWithId,
    @Res() response: Response,
  ): Promise<void> {
    const callbackCandidates = extractOAuthCallbackCandidatesFromRequest(
      request,
      redirectUri,
    );
    request.oauthFrontendCallbackUrl =
      this.oauthService.tryResolveFrontendCallbackUrl(callbackCandidates);

    const { authorizationUrl, signedStateToken } =
      await this.oauthService.createLoginAuthorization(
        provider,
        callbackCandidates,
      );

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
  @ApiQuery({
    name: 'code',
    required: false,
    description: 'Authorization code do OAuth provider trả về',
  })
  @ApiQuery({
    name: 'state',
    required: false,
    description: 'Chuỗi state chống CSRF đối chiếu với cookie oauth_state',
  })
  @ApiQuery({
    name: 'error',
    required: false,
    description: 'Mã lỗi từ OAuth provider khi người dùng từ chối cấp quyền',
  })
  @ApiFoundResponse({
    description:
      'Chuyển hướng 302 về OAUTH_FRONTEND_CALLBACK_URL kèm one-time exchange code, trạng thái liên kết hoặc errorCode',
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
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
      onFrontendCallbackResolved: (frontendCallbackUrl) => {
        request.oauthFrontendCallbackUrl = frontendCallbackUrl;
      },
    });

    response.redirect(HttpStatus.FOUND, redirectUrl);
  }

  @Throttle({ default: AUTH_OAUTH_LINK_THROTTLE })
  @Post(':provider/link')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ResponseMessage(RESPONSE_MESSAGE.OAUTH_LINK_INIT_SUCCESS)
  @ApiOperation({
    summary:
      'Khởi tạo luồng liên kết tài khoản OAuth cho người dùng đang đăng nhập',
  })
  @ApiParam({ name: 'provider', enum: OAuthProvider })
  @ApiSuccessResponse(OAuthLinkInitResponseDto)
  @ApiBadRequestResponse({
    description: 'Nhà cung cấp OAuth không được hỗ trợ',
    type: HttpErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'Tài khoản đã liên kết nhà cung cấp này trước đó',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  @ApiServiceUnavailableResponse({
    description: 'Nhà cung cấp OAuth chưa được cấu hình trên máy chủ',
    type: HttpErrorResponseDto,
  })
  async initAccountLink(
    @CurrentUser() user: UserResponseDto,
    @Param('provider', ParseOAuthProviderPipe) provider: OAuthProvider,
    @Req() request: Request & RequestWithId,
    @Res({ passthrough: true }) response: Response,
  ): Promise<OAuthLinkInitResponseDto> {
    const callbackCandidates =
      extractOAuthCallbackCandidatesFromRequest(request);
    const { authorizationUrl, signedStateToken } =
      await this.oauthService.initAccountLink(
        user.id,
        provider,
        callbackCandidates,
      );

    setOAuthStateCookie(
      response,
      this.oauthStateCookieConfig,
      signedStateToken,
    );

    return { authorizationUrl };
  }

  @Throttle({ default: AUTH_OAUTH_LINK_THROTTLE })
  @Delete(':provider')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary:
      'Hủy liên kết tài khoản OAuth (chặn gỡ phương thức đăng nhập duy nhất)',
  })
  @ApiParam({ name: 'provider', enum: OAuthProvider })
  @ApiNoContentResponse({ description: 'Đã hủy liên kết tài khoản OAuth' })
  @ApiBadRequestResponse({
    description:
      'Nhà cung cấp không hợp lệ hoặc không thể hủy phương thức đăng nhập duy nhất',
    type: HttpErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Tài khoản chưa liên kết với nhà cung cấp này',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async unlinkAccount(
    @CurrentUser() user: UserResponseDto,
    @Param('provider', ParseOAuthProviderPipe) provider: OAuthProvider,
  ): Promise<void> {
    await this.oauthService.unlinkAccount(user.id, provider);
  }
}
