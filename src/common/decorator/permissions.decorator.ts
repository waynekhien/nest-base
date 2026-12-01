import { type CustomDecorator, SetMetadata } from '@nestjs/common';
import { PERMISSIONS_METADATA_KEY } from '../constant/rbac.constant.js';

export const RequirePermissions = (...permissions: string[]): CustomDecorator =>
  SetMetadata(PERMISSIONS_METADATA_KEY, permissions);
