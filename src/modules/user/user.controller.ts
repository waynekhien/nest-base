import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { RESPONSE_MESSAGE } from '../../common/constant/response.constant.js';
import {
  ApiPaginatedResponse,
  ApiSuccessResponse,
} from '../../common/decorator/api-success-response.decorator.js';
import { CurrentUser } from '../../common/decorator/current-user.decorator.js';
import { RequirePermissions } from '../../common/decorator/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorator/response-message.decorator.js';
import { HttpErrorResponseDto } from '../../common/dto/http-error-response.dto.js';
import { PaginationResponseDto } from '../../common/dto/pagination-response.dto.js';
import { UserResponseDto } from '../../common/dto/user-response.dto.js';
import { PermissionCode } from '../../common/enum/permission-code.enum.js';
import { ParseUuidParamPipe } from '../../common/pipe/parse-uuid-param.pipe.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { FindUsersQueryDto } from './dto/find-users-query.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserService } from './user.service.js';

@ApiTags('Admin - Users')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Chưa xác thực hoặc access token không hợp lệ',
  type: HttpErrorResponseDto,
})
@ApiForbiddenResponse({
  description: 'Không có quyền thực hiện thao tác này',
  type: HttpErrorResponseDto,
})
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @RequirePermissions(PermissionCode.USERS_CREATE)
  @ResponseMessage(RESPONSE_MESSAGE.USER_CREATE_SUCCESS)
  @ApiOperation({ summary: 'Tạo người dùng mới' })
  @ApiSuccessResponse(UserResponseDto, HttpStatus.CREATED)
  @ApiConflictResponse({
    description: 'Email đã được sử dụng',
    type: HttpErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Một hoặc nhiều mã vai trò không tồn tại',
    type: HttpErrorResponseDto,
  })
  async create(@Body() createUserDto: CreateUserDto): Promise<UserResponseDto> {
    return this.userService.create(createUserDto);
  }

  @Get()
  @RequirePermissions(PermissionCode.USERS_READ)
  @ApiOperation({
    summary: 'Lấy danh sách người dùng (có phân trang và bộ lọc)',
  })
  @ApiPaginatedResponse(UserResponseDto)
  async findAll(
    @Query() findUsersQuery: FindUsersQueryDto,
  ): Promise<PaginationResponseDto<UserResponseDto>> {
    return this.userService.findAll(findUsersQuery);
  }

  @Get(':id')
  @RequirePermissions(PermissionCode.USERS_READ)
  @ApiOperation({ summary: 'Lấy thông tin một người dùng' })
  @ApiSuccessResponse(UserResponseDto)
  @ApiNotFoundResponse({
    description: 'Không tìm thấy người dùng',
    type: HttpErrorResponseDto,
  })
  async findOne(
    @Param('id', ParseUuidParamPipe) id: string,
  ): Promise<UserResponseDto> {
    return this.userService.findOne(id);
  }

  @Patch(':id')
  @RequirePermissions(PermissionCode.USERS_UPDATE)
  @ResponseMessage(RESPONSE_MESSAGE.USER_UPDATE_SUCCESS)
  @ApiOperation({ summary: 'Cập nhật người dùng' })
  @ApiSuccessResponse(UserResponseDto)
  @ApiNotFoundResponse({
    description: 'Không tìm thấy người dùng hoặc mã vai trò',
    type: HttpErrorResponseDto,
  })
  @ApiConflictResponse({
    description: 'Email đã được sử dụng',
    type: HttpErrorResponseDto,
  })
  async update(
    @Param('id', ParseUuidParamPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    return this.userService.update(id, updateUserDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(PermissionCode.USERS_DELETE)
  @ApiOperation({ summary: 'Xóa người dùng' })
  @ApiNoContentResponse({ description: 'Đã xóa người dùng' })
  @ApiBadRequestResponse({
    description: 'Không thể tự xóa tài khoản của chính mình',
    type: HttpErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Không tìm thấy người dùng',
    type: HttpErrorResponseDto,
  })
  async remove(
    @Param('id', ParseUuidParamPipe) id: string,
    @CurrentUser() currentUser: UserResponseDto,
  ): Promise<void> {
    return this.userService.remove(id, currentUser.id);
  }
}
