export const ROLE_CODE_MAX_LENGTH = 50;
export const ROLE_NAME_MAX_LENGTH = 100;
export const PERMISSION_CODE_MAX_LENGTH = 100;
export const PERMISSION_NAME_MAX_LENGTH = 100;

export const ROLE_CODE_PATTERN = /^[a-z][a-z0-9_-]*$/;
export const PERMISSION_CODE_PATTERN = /^[a-z][a-z0-9_-]*\.[a-z][a-z0-9_-]*$/;

export const ROLES_METADATA_KEY = 'roles';
export const PERMISSIONS_METADATA_KEY = 'permissions';

export const SYSTEM_ROLE = {
  ADMIN: 'admin',
  USER: 'user',
} as const;

export type SystemRoleCode = (typeof SYSTEM_ROLE)[keyof typeof SYSTEM_ROLE];
