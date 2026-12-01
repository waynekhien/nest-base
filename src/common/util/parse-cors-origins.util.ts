import { CORS_WILDCARD } from '../constant/security.constant.js';

export function parseCorsOrigins(rawOrigins: string): boolean | string[] {
  const trimmed = rawOrigins.trim();

  if (trimmed.length === 0) {
    return false;
  }

  if (trimmed === CORS_WILDCARD) {
    return true;
  }

  const origins = trimmed
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : false;
}
