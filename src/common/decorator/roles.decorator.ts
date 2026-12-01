import { type CustomDecorator, SetMetadata } from '@nestjs/common';
import { ROLES_METADATA_KEY } from '../constant/rbac.constant.js';

export const Roles = (...roles: string[]): CustomDecorator =>
  SetMetadata(ROLES_METADATA_KEY, roles);
