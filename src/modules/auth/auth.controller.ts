import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RESPONSE_MESSAGE } from '../../common/constant/response.constant.js';
import {
  AUTH_CHANGE_PASSWORD_THROTTLE,
  AUTH_LOGIN_THROTTLE,
  AUTH_LOGOUT_THROTTLE,
  AUTH_REFRESH_THROTTLE,
  AUTH_REGISTER_THROTTLE,
} from '../../common/constant/security.constant.js';
import { ApiSuccessResponse } from '../../common/decorator/api-success-response.decorator.js';
import { CurrentRefreshToken } from '../../common/decorator/current-refresh-token.decorator.js';
import { CurrentUser } from '../../common/decorator/current-user.decorator.js';
import { Public } from '../../common/decorator/public.decorator.js';
import { ResponseMessage } from '../../common/decorator/response-message.decorator.js';
import { HttpErrorResponseDto } from '../../common/dto/http-error-response.dto.js';
import { UserResponseDto } from '../../common/dto/user-response.dto.js';
import { JwtRefreshGuard } from '../../common/guard/jwt-refresh.guard.js';
import type { VerifiedRefreshToken } from '../../common/interface/verified-refresh-token.interface.js';
import { AuthService } from './auth.service.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { LoginResponseDto } from './dto/login-response.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { RefreshTokenResponseDto } from './dto/refresh-token-response.dto.js';
import { RefreshTokenDto } from './dto/refresh-token.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Throttle({ default: AUTH_REGISTER_THROTTLE })
  @Post('register')
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_REGISTER_SUCCESS)
  @ApiOperation({
    summary: 'Đăng ký tài khoản mới với vai trò mặc định (user)',
  })
  @ApiSuccessResponse(LoginResponseDto, HttpStatus.CREATED)
  @ApiConflictResponse({
    description: 'Email đã được sử dụng',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async register(@Body() registerDto: RegisterDto): Promise<LoginResponseDto> {
    return this.authService.register(registerDto);
  }

  @Public()
  @Throttle({ default: AUTH_LOGIN_THROTTLE })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_LOGIN_SUCCESS)
  @ApiOperation({ summary: 'Đăng nhập bằng email và mật khẩu' })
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
  async login(@Body() loginDto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(loginDto);
  }

  @Public()
  @Throttle({ default: AUTH_REFRESH_THROTTLE })
  @UseGuards(JwtRefreshGuard)
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ResponseMessage(RESPONSE_MESSAGE.AUTH_REFRESH_SUCCESS)
  @ApiOperation({ summary: 'Làm mới access token và refresh token' })
  @ApiSuccessResponse(RefreshTokenResponseDto)
  @ApiUnauthorizedResponse({
    description: 'Refresh token không hợp lệ, đã hết hạn hoặc đã bị thu hồi',
    type: HttpErrorResponseDto,
  })
  @ApiForbiddenResponse({
    description: 'Tài khoản đã bị vô hiệu hóa',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu làm mới token trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async refresh(
    @Body() _refreshTokenDto: RefreshTokenDto,
    @CurrentRefreshToken() verifiedToken: VerifiedRefreshToken,
  ): Promise<RefreshTokenResponseDto> {
    return this.authService.refreshTokens(verifiedToken);
  }

  @Public()
  @Throttle({ default: AUTH_LOGOUT_THROTTLE })
  @UseGuards(JwtRefreshGuard)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Đăng xuất và thu hồi refresh token hiện tại' })
  @ApiNoContentResponse({ description: 'Đã thu hồi phiên đăng nhập' })
  @ApiUnauthorizedResponse({
    description: 'Refresh token không hợp lệ hoặc đã hết hạn',
    type: HttpErrorResponseDto,
  })
  @ApiTooManyRequestsResponse({
    description: 'Gửi quá nhiều yêu cầu đăng xuất trong thời gian ngắn',
    type: HttpErrorResponseDto,
  })
  async logout(
    @Body() _refreshTokenDto: RefreshTokenDto,
    @CurrentRefreshToken() verifiedToken: VerifiedRefreshToken,
  ): Promise<void> {
    return this.authService.logout(verifiedToken);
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
  async logoutAll(@CurrentUser() user: UserResponseDto): Promise<void> {
    return this.authService.logoutAll(user.id);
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
  ): Promise<void> {
    return this.authService.changePassword(user.id, changePasswordDto);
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
      'Cập nhật thông tin cá nhân (tên, mô tả, giới tính và số điện thoại)',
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
