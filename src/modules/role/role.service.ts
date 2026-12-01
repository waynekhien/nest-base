import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import { SYSTEM_ROLE } from '../../common/constant/rbac.constant.js';
import { Permission } from '../../common/entity/permission.entity.js';
import { Role } from '../../common/entity/role.entity.js';
import { ServerException } from '../../common/exception/server.exception.js';
import { isUniqueViolation } from '../../common/util/is-unique-violation.util.js';
import { CreateRoleDto } from './dto/create-role.dto.js';
import { PermissionResponseDto } from './dto/permission-response.dto.js';
import { RoleResponseDto } from './dto/role-response.dto.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';

@Injectable()
export class RoleService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
  ) {}

  async findAllPermissions(): Promise<PermissionResponseDto[]> {
    const permissions = await this.permissionRepository.find({
      order: { code: 'ASC' },
    });

    return permissions.map((permission) =>
      this.mapPermissionToResponse(permission),
    );
  }

  async findAll(): Promise<RoleResponseDto[]> {
    const roles = await this.roleRepository.find({
      relations: { permissions: true },
      order: { isSystem: 'DESC', code: 'ASC' },
    });

    return roles.map((role) => this.mapRoleToResponse(role));
  }

  async findOne(id: string): Promise<RoleResponseDto> {
    const role = await this.findRoleOrFail(id);

    return this.mapRoleToResponse(role);
  }

  async create(createRoleDto: CreateRoleDto): Promise<RoleResponseDto> {
    const isCodeTaken = await this.roleRepository.exists({
      where: { code: createRoleDto.code },
    });

    if (isCodeTaken) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.ROLE_ALREADY_EXISTS,
      );
    }

    const permissions = createRoleDto.permissionCodes?.length
      ? await this.resolvePermissionsByCodes(createRoleDto.permissionCodes)
      : [];

    const role = this.roleRepository.create({
      code: createRoleDto.code,
      name: createRoleDto.name,
      description: createRoleDto.description ?? null,
      isSystem: false,
      permissions,
    });
    const savedRole = await this.saveRole(role);

    return this.mapRoleToResponse(savedRole);
  }

  async update(
    id: string,
    updateRoleDto: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    const role = await this.findRoleOrFail(id);

    if (
      role.code === SYSTEM_ROLE.ADMIN &&
      updateRoleDto.permissionCodes !== undefined
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.SYSTEM_ROLE_PROTECTED,
      );
    }

    if (updateRoleDto.name !== undefined) {
      role.name = updateRoleDto.name;
    }

    if (updateRoleDto.description !== undefined) {
      role.description = updateRoleDto.description;
    }

    if (updateRoleDto.permissionCodes !== undefined) {
      role.permissions = await this.resolvePermissionsByCodes(
        updateRoleDto.permissionCodes,
      );
    }

    const savedRole = await this.saveRole(role);

    return this.mapRoleToResponse(savedRole);
  }

  async remove(id: string): Promise<void> {
    const role = await this.findRoleOrFail(id);

    if (role.isSystem) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.SYSTEM_ROLE_PROTECTED,
      );
    }

    await this.roleRepository.delete(id);
  }

  async resolveRolesByCodes(roleCodes: string[]): Promise<Role[]> {
    const uniqueCodes = [...new Set(roleCodes)];

    if (uniqueCodes.length === 0) {
      return [];
    }

    const roles = await this.roleRepository.find({
      where: { code: In(uniqueCodes) },
      relations: { permissions: true },
    });

    if (roles.length !== uniqueCodes.length) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.ROLE_NOT_FOUND);
    }

    return roles;
  }

  async getDefaultUserRole(): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { code: SYSTEM_ROLE.USER },
      relations: { permissions: true },
    });

    if (!role) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.ROLE_NOT_FOUND);
    }

    return role;
  }

  private async findRoleOrFail(id: string): Promise<Role> {
    const role = await this.roleRepository.findOne({
      where: { id },
      relations: { permissions: true },
    });

    if (!role) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.ROLE_NOT_FOUND);
    }

    return role;
  }

  private async resolvePermissionsByCodes(
    permissionCodes: string[],
  ): Promise<Permission[]> {
    const uniqueCodes = [...new Set(permissionCodes)];

    if (uniqueCodes.length === 0) {
      return [];
    }

    const permissions = await this.permissionRepository.find({
      where: { code: In(uniqueCodes) },
    });

    if (permissions.length !== uniqueCodes.length) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.PERMISSION_NOT_FOUND,
      );
    }

    return permissions;
  }

  private async saveRole(role: Role): Promise<Role> {
    try {
      return await this.roleRepository.save(role);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.ROLE_ALREADY_EXISTS,
          { cause: error },
        );
      }

      throw error;
    }
  }

  private mapRoleToResponse(role: Role): RoleResponseDto {
    const permissions = [
      ...new Set((role.permissions ?? []).map((permission) => permission.code)),
    ].sort();

    return {
      id: role.id,
      code: role.code,
      name: role.name,
      description: role.description,
      isSystem: role.isSystem,
      permissions,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }

  private mapPermissionToResponse(
    permission: Permission,
  ): PermissionResponseDto {
    return {
      id: permission.id,
      code: permission.code,
      name: permission.name,
      description: permission.description,
      createdAt: permission.createdAt,
      updatedAt: permission.updatedAt,
    };
  }
}
