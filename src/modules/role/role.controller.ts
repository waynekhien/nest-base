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
  ApiSuccessArrayResponse,
  ApiSuccessResponse,
} from '../../common/decorator/api-success-response.decorator.js';
import { RequirePermissions } from '../../common/decorator/permissions.decorator.js';
import { ResponseMessage } from '../../common/decorator/response-message.decorator.js';
import { HttpErrorResponseDto } from '../../common/dto/http-error-response.dto.js';
import { PermissionCode } from '../../common/enum/permission-code.enum.js';
import { ParseUuidParamPipe } from '../../common/pipe/parse-uuid-param.pipe.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { PermissionResponseDto } from './dto/permission-response.dto.js';
import { RoleResponseDto } from './dto/role-response.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { RoleService } from './role.service.js';

@ApiTags('Admin - Roles')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Chưa xác thực hoặc access token không hợp lệ',
  type: HttpErrorResponseDto,
})
@ApiForbiddenResponse({
  description: 'Không có quyền thực hiện thao tác này',
  type: HttpErrorResponseDto,
})
@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Get('permissions')
  @RequirePermissions(PermissionCode.PERMISSIONS_READ)
  @ApiOperation({ summary: 'Lấy danh sách toàn bộ quyền hệ thống' })
  @ApiSuccessArrayResponse(PermissionResponseDto)
  async findAllPermissions(): Promise<PermissionResponseDto[]> {
    return this.roleService.findAllPermissions();
  }

  @Get()
  @RequirePermissions(PermissionCode.ROLES_READ)
  @ApiOperation({ summary: 'Lấy danh sách toàn bộ vai trò' })
  @ApiSuccessArrayResponse(RoleResponseDto)
  async findAll(): Promise<RoleResponseDto[]> {
    return this.roleService.findAll();
  }

  @Get(':id')
  @RequirePermissions(PermissionCode.ROLES_READ)
  @ApiOperation({ summary: 'Lấy chi tiết một vai trò' })
  @ApiSuccessResponse(RoleResponseDto)
  @ApiNotFoundResponse({
    description: 'Không tìm thấy vai trò',
    type: HttpErrorResponseDto,
  })
  async findOne(
    @Param('id', ParseUuidParamPipe) id: string,
  ): Promise<RoleResponseDto> {
    return this.roleService.findOne(id);
  }

  @Post()
  @RequirePermissions(PermissionCode.ROLES_CREATE)
  @ResponseMessage(RESPONSE_MESSAGE.ROLE_CREATE_SUCCESS)
  @ApiOperation({ summary: 'Tạo vai trò tùy chỉnh mới' })
  @ApiSuccessResponse(RoleResponseDto, HttpStatus.CREATED)
  @ApiConflictResponse({
    description: 'Mã vai trò đã tồn tại',
    type: HttpErrorResponseDto,
  })
  @ApiNotFoundResponse({
    description: 'Một hoặc nhiều mã quyền không tồn tại',
    type: HttpErrorResponseDto,
  })
  async create(@Body() createRoleDto: CreateRoleDto): Promise<RoleResponseDto> {
    return this.roleService.create(createRoleDto);
  }

  @Patch(':id')
  @RequirePermissions(PermissionCode.ROLES_UPDATE)
  @ResponseMessage(RESPONSE_MESSAGE.ROLE_UPDATE_SUCCESS)
  @ApiOperation({
    summary: 'Cập nhật thông tin và danh sách quyền của vai trò',
  })
  @ApiSuccessResponse(RoleResponseDto)
  @ApiNotFoundResponse({
    description: 'Không tìm thấy vai trò hoặc mã quyền',
    type: HttpErrorResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Không được phép thay đổi quyền của vai trò admin hệ thống',
    type: HttpErrorResponseDto,
  })
  async update(
    @Param('id', ParseUuidParamPipe) id: string,
    @Body() updateRoleDto: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    return this.roleService.update(id, updateRoleDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermissions(PermissionCode.ROLES_DELETE)
  @ApiOperation({ summary: 'Xóa vai trò tùy chỉnh' })
  @ApiNoContentResponse({ description: 'Đã xóa vai trò' })
  @ApiNotFoundResponse({
    description: 'Không tìm thấy vai trò',
    type: HttpErrorResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Không thể xóa vai trò mặc định của hệ thống',
    type: HttpErrorResponseDto,
  })
  async remove(@Param('id', ParseUuidParamPipe) id: string): Promise<void> {
    return this.roleService.remove(id);
  }
}
