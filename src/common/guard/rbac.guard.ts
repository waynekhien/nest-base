import {
  type CanActivate,
  type ExecutionContext,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ERROR_RESPONSE } from '../constant/error-response.constant.js';
import {
  PERMISSIONS_METADATA_KEY,
  ROLES_METADATA_KEY,
} from '../constant/rbac.constant.js';
import { IS_PUBLIC_KEY } from '../decorator/public.decorator.js';
import type { UserResponseDto } from '../dto/user-response.dto.js';
import { ServerException } from '../exception/server.exception.js';

interface RequestWithAuthenticatedUser {
  user?: UserResponseDto;
}

@Injectable()
export class RbacGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const targets = [context.getHandler(), context.getClass()];
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(
      IS_PUBLIC_KEY,
      targets,
    );

    if (isPublic) {
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<
      string[] | undefined
    >(ROLES_METADATA_KEY, targets);
    const requiredPermissions = this.reflector.getAllAndOverride<
      string[] | undefined
    >(PERMISSIONS_METADATA_KEY, targets);

    const hasRoleRequirement = Boolean(requiredRoles && requiredRoles.length);
    const hasPermissionRequirement = Boolean(
      requiredPermissions && requiredPermissions.length,
    );

    if (!hasRoleRequirement && !hasPermissionRequirement) {
      return true;
    }

    const request = context
      .switchToHttp()
      .getRequest<RequestWithAuthenticatedUser>();
    const user = request.user;

    if (!user) {
      throw ServerException.fromErrorResponse(ERROR_RESPONSE.UNAUTHORIZED);
    }

    if (
      requiredRoles &&
      requiredRoles.length > 0 &&
      !requiredRoles.some((role) => user.roles.includes(role))
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.RESOURCE_FORBIDDEN,
      );
    }

    if (
      requiredPermissions &&
      requiredPermissions.length > 0 &&
      !requiredPermissions.every((permission) =>
        user.permissions.includes(permission),
      )
    ) {
      throw ServerException.fromErrorResponse(
        ERROR_RESPONSE.RESOURCE_FORBIDDEN,
      );
    }

    return true;
  }
}
