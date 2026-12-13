import { UserResponseDto } from '../dto/user-response.dto.js';
import { User } from '../entity/user.entity.js';

export function mapUserToResponseDto(user: User): UserResponseDto {
  const userRoles = user.roles ?? [];
  const roles = [...new Set(userRoles.map((role) => role.code))].sort();
  const permissions = [
    ...new Set(
      userRoles.flatMap((role) =>
        (role.permissions ?? []).map((permission) => permission.code),
      ),
    ),
  ].sort();

  return {
    id: user.id,
    email: user.email,
    name: user.name,
    description: user.description,
    gender: user.gender,
    phone: user.phone,
    dateOfBirth: user.dateOfBirth,
    isActive: user.isActive,
    hasPassword: user.hasPassword,
    roles,
    permissions,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
