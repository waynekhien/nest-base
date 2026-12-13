import { Injectable } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, type EntityManager, IsNull, Repository } from 'typeorm';
import { ERROR_RESPONSE } from '../../common/constant/error-response.constant.js';
import {
  INITIAL_TOKEN_VERSION,
  TOKEN_VERSION_INCREMENT,
} from '../../common/constant/user.constant.js';
import { PaginationResponseDto } from '../../common/dto/pagination-response.dto.js';
import { UserResponseDto } from '../../common/dto/user-response.dto.js';
import { RefreshToken } from '../../common/entity/refresh-token.entity.js';
import { User } from '../../common/entity/user.entity.js';
import { UserGender } from '../../common/enum/user-gender.enum.js';
import { ServerException } from '../../common/exception/server.exception.js';
import { buildPaginationMetadata } from '../../common/util/build-pagination-metadata.util.js';
import { escapeLikePattern } from '../../common/util/escape-like-pattern.util.js';
import { hashPassword } from '../../common/util/hash-password.util.js';
import { isUniqueViolation } from '../../common/util/is-unique-violation.util.js';
import { mapUserToResponseDto } from '../../common/util/map-user-to-response.util.js';
import { RoleService } from '../role/role.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { FindUsersQueryDto } from './dto/find-users-query.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

export interface RegisterUserInput {
  email: string;
  name: string;
  password: string;
  description?: string | null;
  gender?: UserGender | null;
  phone?: string | null;
  dateOfBirth?: string | null;
}

export interface CreateOAuthUserInput {
  email: string;
  name: string;
}

export interface UpdateOwnProfileInput {
  name?: string;
  description?: string | null;
  gender?: UserGender | null;
  phone?: string | null;
  dateOfBirth?: string | null;
}

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectDataSource()
    private readonly dataSource: DataSource,
    private readonly roleService: RoleService,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<UserResponseDto> {
    await this.assertEmailAvailable(createUserDto.email);

    const roles = createUserDto.roleCodes?.length
      ? await this.roleService.resolveRolesByCodes(createUserDto.roleCodes)
      : [await this.roleService.getDefaultUserRole()];

    const user = this.userRepository.create({
      email: createUserDto.email,
      name: createUserDto.name,
      description: createUserDto.description ?? null,
      gender: createUserDto.gender ?? null,
      phone: createUserDto.phone ?? null,
      dateOfBirth: createUserDto.dateOfBirth ?? null,
      isActive: createUserDto.isActive,
      tokenVersion: INITIAL_TOKEN_VERSION,
      password: await hashPassword(createUserDto.password),
      roles,
    });
    const savedUser = await this.saveUser(this.userRepository.manager, user);

    return mapUserToResponseDto(savedUser);
  }

  async createRegisteredUser(
    manager: EntityManager,
    input: RegisterUserInput,
  ): Promise<User> {
    await this.assertEmailAvailable(input.email);

    const defaultRole = await this.roleService.getDefaultUserRole();
    const user = manager.create(User, {
      email: input.email,
      name: input.name,
      description: input.description ?? null,
      gender: input.gender ?? null,
      phone: input.phone ?? null,
      dateOfBirth: input.dateOfBirth ?? null,
      isActive: true,
      tokenVersion: INITIAL_TOKEN_VERSION,
      password: await hashPassword(input.password),
      roles: [defaultRole],
    });

    return this.saveUser(manager, user);
  }

  async createOAuthUser(
    manager: EntityManager,
    input: CreateOAuthUserInput,
  ): Promise<User> {
    const defaultRole = await this.roleService.getDefaultUserRole();
    const user = manager.create(User, {
      email: input.email,
      name: input.name,
      description: null,
      gender: null,
      phone: null,
      dateOfBirth: null,
      isActive: true,
      tokenVersion: INITIAL_TOKEN_VERSION,
      password: null,
      emailVerifiedAt: new Date(),
      roles: [defaultRole],
    });

    return this.saveUser(manager, user);
  }

  async findAll(
    query: FindUsersQueryDto,
  ): Promise<PaginationResponseDto<UserResponseDto>> {
    const { page, pageSize, search, isActive, role, gender } = query;
    const queryBuilder = this.userRepository
      .createQueryBuilder('user')
      .leftJoinAndSelect('user.roles', 'role')
      .leftJoinAndSelect('role.permissions', 'permission');

    if (search) {
      const escapedSearch = `%${escapeLikePattern(search)}%`;
      queryBuilder.andWhere(
        "(user.email ILIKE :search ESCAPE '\\' OR user.name ILIKE :search ESCAPE '\\' OR user.phone ILIKE :search ESCAPE '\\')",
        { search: escapedSearch },
      );
    }

    if (isActive !== undefined) {
      queryBuilder.andWhere('user.isActive = :isActive', { isActive });
    }

    if (role) {
      queryBuilder.innerJoin(
        'user.roles',
        'filterRole',
        'filterRole.code = :roleCode',
        { roleCode: role },
      );
    }

    if (gender !== undefined) {
      queryBuilder.andWhere('user.gender = :gender', { gender });
    }

    const [users, total] = await queryBuilder
      .orderBy('user.createdAt', 'DESC')
      .addOrderBy('user.id', 'ASC')
      .skip((page - 1) * pageSize)
      .take(pageSize)
      .getManyAndCount();

    return {
      data: users.map(mapUserToResponseDto),
      meta: buildPaginationMetadata(total, page, pageSize),
    };
  }

  async findOne(id: string): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(id);

    return mapUserToResponseDto(user);
  }

  async findByEmailForAuth(email: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .leftJoinAndSelect('user.roles', 'role')
      .leftJoinAndSelect('role.permissions', 'permission')
      .where('user.email = :email', { email })
      .getOne();
  }

  async findByIdForAuth(id: string): Promise<User | null> {
    return this.userRepository
      .createQueryBuilder('user')
      .addSelect('user.password')
      .where('user.id = :id', { id })
      .getOne();
  }

  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(id);

    if (
      updateUserDto.email !== undefined &&
      updateUserDto.email !== user.email
    ) {
      await this.assertEmailAvailable(updateUserDto.email);
    }

    const shouldRevokeRefreshTokens =
      updateUserDto.password !== undefined || updateUserDto.isActive === false;

    await this.applyUserUpdates(user, updateUserDto);

    const savedUser = shouldRevokeRefreshTokens
      ? await this.saveUserAndRevokeRefreshTokens(user)
      : await this.saveUser(this.userRepository.manager, user);

    return mapUserToResponseDto(savedUser);
  }

  async updateOwnProfile(
    id: string,
    input: UpdateOwnProfileInput,
  ): Promise<UserResponseDto> {
    const user = await this.findUserOrFail(id);

    if (input.name !== undefined) {
      user.name = input.name;
    }

    if (input.description !== undefined) {
      user.description = input.description;
    }

    if (input.gender !== undefined) {
      user.gender = input.gender;
    }

    if (input.phone !== undefined) {
      user.phone = input.phone;
    }

    if (input.dateOfBirth !== undefined) {
      user.dateOfBirth = input.dateOfBirth;
    }

    const savedUser = await this.saveUser(this.userRepository.manager, user);

    return mapUserToResponseDto(savedUser);
  }

  async updatePasswordAndRevokeTokens(
    id: string,
    newPassword: string,
  ): Promise<void> {
    const hashedPassword = await hashPassword(newPassword);

    await this.dataSource.transaction(async (manager) => {
      const updateResult = await manager.update(
        User,
        { id },
        { password: hashedPassword },
      );

      if (!updateResult.affected) {
        throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_NOT_FOUND);
      }

      await manager.increment(
        User,
        { id },
        'tokenVersion',
        TOKEN_VERSION_INCREMENT,
      );

      await manager.update(
        RefreshToken,
        { userId: id, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );
    });
  }

  async setInitialPassword(
    id: string,
    newPassword: string,
  ): Promise<UserResponseDto> {
    return this.dataSource.transaction(async (manager) => {
      const user = await manager.findOne(User, {
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });

      if (!user) {
        throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_NOT_FOUND);
      }

      if (user.hasPassword) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.PASSWORD_ALREADY_SET,
        );
      }

      const hashedPassword = await hashPassword(newPassword);
      await manager.update(User, { id }, { password: hashedPassword });

      const updatedUser = await manager.findOne(User, {
        where: { id },
        relations: { roles: { permissions: true } },
      });

      if (!updatedUser) {
        throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_NOT_FOUND);
      }

      return mapUserToResponseDto(updatedUser);
    });
  }

  async remove(id: string, currentUserId: string): Promise<void> {
    if (id === currentUserId) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.CANNOT_DELETE_SELF,
      );
    }

    const deleteResult = await this.userRepository.delete(id);

    if (!deleteResult.affected) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_NOT_FOUND);
    }
  }

  async assertEmailAvailable(email: string): Promise<void> {
    const isEmailTaken = await this.userRepository.exists({ where: { email } });

    if (isEmailTaken) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.USER_ALREADY_EXISTS,
      );
    }
  }

  private async findUserOrFail(id: string): Promise<User> {
    const user = await this.userRepository.findOne({
      where: { id },
      relations: { roles: { permissions: true } },
    });

    if (!user) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.USER_NOT_FOUND);
    }

    return user;
  }

  private async applyUserUpdates(
    user: User,
    updateUserDto: UpdateUserDto,
  ): Promise<void> {
    if (
      updateUserDto.email !== undefined &&
      updateUserDto.email !== user.email
    ) {
      user.email = updateUserDto.email;
      user.emailVerifiedAt = null;
    }

    if (updateUserDto.name !== undefined) {
      user.name = updateUserDto.name;
    }

    if (updateUserDto.description !== undefined) {
      user.description = updateUserDto.description;
    }

    if (updateUserDto.gender !== undefined) {
      user.gender = updateUserDto.gender;
    }

    if (updateUserDto.phone !== undefined) {
      user.phone = updateUserDto.phone;
    }

    if (updateUserDto.dateOfBirth !== undefined) {
      user.dateOfBirth = updateUserDto.dateOfBirth;
    }

    if (updateUserDto.isActive !== undefined) {
      user.isActive = updateUserDto.isActive;
    }

    if (updateUserDto.password !== undefined) {
      user.password = await hashPassword(updateUserDto.password);
    }

    if (updateUserDto.roleCodes !== undefined) {
      user.roles = await this.roleService.resolveRolesByCodes(
        updateUserDto.roleCodes,
      );
    }
  }

  private async saveUserAndRevokeRefreshTokens(user: User): Promise<User> {
    return this.dataSource.transaction(async (manager) => {
      const savedUser = await this.saveUser(manager, user);

      await manager.increment(
        User,
        { id: savedUser.id },
        'tokenVersion',
        TOKEN_VERSION_INCREMENT,
      );
      savedUser.tokenVersion += TOKEN_VERSION_INCREMENT;

      await manager.update(
        RefreshToken,
        { userId: savedUser.id, revokedAt: IsNull() },
        { revokedAt: new Date() },
      );

      return savedUser;
    });
  }

  private async saveUser(manager: EntityManager, user: User): Promise<User> {
    try {
      return await manager.save(User, user);
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        throw ServerException.fromErrorResponse(
          ERROR_RESPONSE.USER_ALREADY_EXISTS,
          { cause: error },
        );
      }

      throw error;
    }
  }
}
