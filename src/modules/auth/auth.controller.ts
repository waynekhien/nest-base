import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCookieAuth,
  ApiForbiddenResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { Response } from 'express';
import { AUTH_ROUTE_PATH } from '../../common/constant/auth.constant.js';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import { RESPONSE_MESSAGE } from '../../common/constant/response.constant.js';
import {
  AUTH_CHANGE_PASSWORD_THROTTLE,
  AUTH_LOGIN_THROTTLE,
  AUTH_LOGOUT_THROTTLE,
  AUTH_REFRESH_THROTTLE,
  AUTH_REGISTER_THROTTLE,
  AUTH_SET_PASSWORD_THROTTLE,
  CSRF_HEADER_SWAGGER_NAME,
  CSRF_HEADER_VALUE,
} from '../../common/constant/security.constant.js';
import { ApiSuccessResponse } from '../../common/decorator/api-success-response.decorator.js';
import { CurrentRefreshToken } from '../../common/decorator/current-refresh-token.decorator.js';
import { CurrentUser } from '../../common/decorator/current-user.decorator.js';
import { Public } from '../../common/decorator/public.decorator.js';
import { ResponseMessage } from '../../common/decorator/response-message.decorator.js';
import { HttpErrorResponseDto } from '../../common/dto/http-error-response.dto.js';
import { UserResponseDto } from '../../common/dto/user-response.dto.js';
import { ServerException } from '../../common/exception/server.exception.js';
import { CookieCsrfGuard } from '../../common/guard/cookie-csrf.guard.js';
import { JwtRefreshGuard } from '../../common/guard/jwt-refresh.guard.js';
import type { AuthCookieConfig } from '../../common/interface/auth-cookie-config.interface.js';
import type { VerifiedRefreshToken } from '../../common/interface/verified-refresh-token.interface.js';
import {
  clearRefreshTokenCookie,
  resolveAuthCookieConfig,
  setRefreshTokenCookie,
} from '../../common/util/auth-cookie.util.js';
import type { EnvConfig } from '../../config/env.validation.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginResponseDto } from './dto/login-response.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenResponseDto } from './dto/refresh-token-response.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SetPasswordDto } from './dto/set-password.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

function isCookieClearableAuthError(error: unknown): boolean {
  if (!(error instanceof ServerException)) {
    return false;
  }

  return (
    error.errorCode === ERROR_RESPONSE.INVALID_REFRESH_TOKEN.errorCode ||
    error.errorCode === ERROR_RESPONSE.USER_DEACTIVATED.errorCode
  );
}

@ApiTags('Auth')
@Controller(AUTH_ROUTE_PATH)
export class AuthController {
  private readonly authCookieConfig: AuthCookieConfig;

  constructor(
    private readonly authService: AuthService,
    configService: ConfigService<EnvConfig, true>,
  ) {
    this.authCookieConfig = resolveAuthCookieConfig(configService);
  }

  @Public()
  @Throttle({ default: AUTH_REGISTER_THROTTLE })
  @Post('register')
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_REGISTER_SUCCESS)
  @ApiOperation({
    summary: 'Đăng ký tài khoản mới với vai trò mặc định (user)',
  })
  @ApiSuccessResponse(UserResponseDto, HttpStatus.CREATED)
  @ApiConflictResponse({
    description: 'Email đã được sử dụng',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async register(@Body() registerDto: RegisterDto): Promise<UserResponseDto> {
    return this.authService.register(registerDto);
  }

  @Public()
  @Throttle({ default: AUTH_LOGIN_THROTTLE })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_LOGIN_SUCCESS)
  @ApiOperation({
    summary: 'Đăng nhập bằng email và mật khẩu (cấp refresh token qua HttpOnly Cookie)',
  })
  @ApiSuccessResponse(LoginResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Email hoặc mật khẩu không chính xác',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu đăng nhập trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async login(
    @Body() loginDto: LoginDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<LoginResponseDto> {
    const session = await this.authService.login(loginDto);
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
  @Throttle({ default: AUTH_REFRESH_THROTTLE })
  @UseGuards(CookieCsrfGuard, JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_REFRESH_SUCCESS)
  @ApiCookieAuth()
  @ApiHeader({
    name: CSRF_HEADER_SWAGGER_NAME,
    required: true,
    description: 'Header bảo vệ CSRF cho endpoint đọc HttpOnly Cookie',
    schema: { type: 'string', default: CSRF_HEADER_VALUE },
  })
  @ApiOperation({
    summary: 'Làm mới access token và xoay vòng refresh token trong HttpOnly Cookie',
  })
  @ApiSuccessResponse(RefreshTokenResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Refresh token không hợp lệ, đã hết hạn hoặc đã bị thu hồi',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa hoặc vi phạm kiểm tra CSRF',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu làm mới token trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async refresh(
    @CurrentRefreshToken() verifiedToken: VerifiedRefreshToken,
    @Res({ passthrough: true }) response: Response,
  ): Promise<RefreshTokenResponseDto> {
    try {
      const session = await this.authService.refreshTokens(verifiedToken);
      setRefreshTokenCookie(
        response,
        this.authCookieConfig,
        session.refreshToken,
        session.refreshTokenExpiresAt,
      );

      return {
        accessToken: session.accessToken,
      };
    } catch (error: unknown) {
      if (isCookieClearableAuthError(error)) {
        clearRefreshTokenCookie(response, this.authCookieConfig);
      }

      throw error;
    }
  }

  @Public()
  @Throttle({ default: AUTH_LOGOUT_THROTTLE })
  @UseGuards(CookieCsrfGuard, JwtRefreshGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCookieAuth()
  @ApiHeader({
    name: CSRF_HEADER_SWAGGER_NAME,
    required: true,
    description: 'Header bảo vệ CSRF cho endpoint đọc HttpOnly Cookie',
    schema: { type: 'string', default: CSRF_HEADER_VALUE },
  })
  @ApiOperation({
    summary: 'Đăng xuất, thu hồi refresh token hiện tại và xóa HttpOnly Cookie',
  })
  @ApiNoContentResponse({ description: 'Đã thu hồi phiên đăng nhập' })
  @ApiUnauthorizedResponse({
    description: 'Refresh token không hợp lệ hoặc đã hết hạn',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Yêu cầu vi phạm kiểm tra bảo mật CSRF',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu đăng xuất trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async logout(
    @CurrentRefreshToken() verifiedToken: VerifiedRefreshToken,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    try {
      await this.authService.logout(verifiedToken);
      clearRefreshTokenCookie(response, this.authCookieConfig);
    } catch (error: unknown) {
      if (isCookieClearableAuthError(error)) {
        clearRefreshTokenCookie(response, this.authCookieConfig);
      }

      throw error;
    }
  }

  @Post('logout-all')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Đăng xuất trên mọi thiết bị và thu hồi toàn bộ refresh token',
  })
  @ApiNoContentResponse({
    description: 'Đã thu hồi toàn bộ phiên đăng nhập của người dùng',
  })
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  async logoutAll(
    @CurrentUser() user: UserResponseDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.logoutAll(user.id);
    clearRefreshTokenCookie(response, this.authCookieConfig);
  }

  @Throttle({ default: AUTH_CHANGE_PASSWORD_THROTTLE })
  @Patch('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Đổi mật khẩu cá nhân và thu hồi toàn bộ refresh token cũ',
  })
  @ApiNoContentResponse({ description: 'Đổi mật khẩu thành công' })
  @ApiBadRequestResponse({
    description:
      'Mật khẩu hiện tại không chính xác hoặc mật khẩu mới trùng mật khẩu cũ',
    type: HttpErrorResponseDto,
  })
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu đổi mật khẩu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async changePassword(
    @CurrentUser() user: UserResponseDto,
    @Body() changePasswordDto: ChangePasswordDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await this.authService.changePassword(user.id, changePasswordDto);
    clearRefreshTokenCookie(response, this.authCookieConfig);
  }

  @Throttle({ default: AUTH_SET_PASSWORD_THROTTLE })
  @Post('set-password')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_SET_PASSWORD_SUCCESS)
  @ApiOperation({
    summary:
      'Thiết lập mật khẩu lần đầu cho tài khoản tạo qua OAuth (hasPassword = false)',
  })
  @ApiSuccessResponse(UserResponseDto)
  @ApiBadRequestResponse({
    description: 'Tài khoản đã có mật khẩu trước đó',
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
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu thiết lập mật khẩu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async setPassword(
    @CurrentUser() user: UserResponseDto,
    @Body() setPasswordDto: SetPasswordDto,
  ): Promise<UserResponseDto> {
    return this.authService.setPassword(user.id, setPasswordDto);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Lấy thông tin người dùng đang đăng nhập' })
  @ApiSuccessResponse(UserResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  getMe(@CurrentUser() user: UserResponseDto): UserResponseDto {
    return user;
  }

  @Patch('me')
  @ApiBearerAuth()
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_UPDATE_PROFILE_SUCCESS)
  @ApiOperation({
    summary:
      'Cập nhật thông tin cá nhân (tên, mô tả, giới tính, số điện thoại và ngày sinh)',
  })
  @ApiSuccessResponse(UserResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Chưa xác thực hoặc access token không hợp lệ',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  async updateMe(
    @CurrentUser() user: UserResponseDto,
    @Body() updateProfileDto: UpdateProfileDto,
  ): Promise<UserResponseDto> {
    return this.authService.updateProfile(user.id, updateProfileDto);
  }
}
