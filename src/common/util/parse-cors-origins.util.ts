import { CORS_WILDCARD } from '../constant/security.constant.js';

const TRAILING_SLASHES_PATTERN = /\/+$/;

export function normalizeOrigin(origin: string): string {
  return origin.trim().replace(TRAILING_SLASHES_PATTERN, '').toLowerCase();
}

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
    .map((origin) => origin.trim().replace(TRAILING_SLASHES_PATTERN, ''))
    .filter((origin) => origin.length > 0);

  return origins.length > 0 ? origins : false;
}
