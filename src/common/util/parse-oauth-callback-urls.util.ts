import { OAUTH_START_QUERY_PARAM } from '../constant/oauth.constant.js';
import type { RequestWithId } from '../interface/request-with-id.interface.js';
import { normalizeOrigin } from './parse-cors-origins.util.js';

const HTTP_URL_PROTOCOLS = new Set(['http:', 'https:']);
const TRAILING_SLASHES_PATTERN = /\/+$/;

export interface OAuthFrontendCallbackCandidates {
  requestedUrl?: string | null;
  requestOrigin?: string | null;
  refererUrl?: string | null;
}

function extractFirstNonEmptyString(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (Array.isArray(value) && value.length > 0) {
    const first: unknown = value[0];

    if (typeof first === 'string') {
      const trimmed = first.trim();
      return trimmed.length > 0 ? trimmed : null;
    }
  }

  return null;
}

export function extractOAuthCallbackCandidatesFromRequest(
  request: RequestWithId,
  explicitRedirectUri?: string,
): OAuthFrontendCallbackCandidates {
  return {
    requestedUrl:
      extractFirstNonEmptyString(explicitRedirectUri) ??
      extractFirstNonEmptyString(
        request.query?.[OAUTH_START_QUERY_PARAM.REDIRECT_URI],
      ),
    requestOrigin: extractFirstNonEmptyString(request.headers?.origin),
    refererUrl: extractFirstNonEmptyString(request.headers?.referer),
  };
}

export function isValidHttpUrl(value: string): boolean {
  if (!URL.canParse(value)) {
    return false;
  }

  return HTTP_URL_PROTOCOLS.has(new URL(value).protocol);
}

function normalizeCallbackUrlForMatch(value: string): string | null {
  if (!isValidHttpUrl(value)) {
    return null;
  }

  const parsed = new URL(value);
  const normalizedPathname =
    parsed.pathname.replace(TRAILING_SLASHES_PATTERN, '') || '/';

  return `${normalizeOrigin(parsed.origin)}${normalizedPathname}`;
}

function extractNormalizedOriginFromUrl(value: string): string | null {
  if (!isValidHttpUrl(value)) {
    return null;
  }

  return normalizeOrigin(new URL(value).origin);
}

export function parseOAuthFrontendCallbackUrls(
  rawValue: string | undefined,
): string[] {
  if (rawValue === undefined) {
    return [];
  }

  const uniqueUrls: string[] = [];
  const seenUrls = new Set<string>();

  for (const part of rawValue.split(',')) {
    const trimmed = part.trim();

    if (trimmed.length === 0 || seenUrls.has(trimmed)) {
      continue;
    }

    seenUrls.add(trimmed);
    uniqueUrls.push(trimmed);
  }

  return uniqueUrls;
}

// Chỉ trả về URL nằm trong allowlist đã cấu hình trên máy chủ (chống Open Redirect)
export function resolveAllowedOAuthFrontendCallbackUrl(
  allowedUrls: readonly string[],
  candidates: OAuthFrontendCallbackCandidates = {},
): string {
  const defaultUrl = allowedUrls[0];

  if (candidates.requestedUrl) {
    const normalizedRequested = normalizeCallbackUrlForMatch(
      candidates.requestedUrl,
    );

    if (normalizedRequested !== null) {
      const exactMatch = allowedUrls.find(
        (allowedUrl) =>
          normalizeCallbackUrlForMatch(allowedUrl) === normalizedRequested,
      );

      if (exactMatch !== undefined) {
        return exactMatch;
      }
    }
  }

  if (candidates.requestOrigin) {
    const normalizedRequestOrigin = normalizeOrigin(candidates.requestOrigin);
    const originMatch = allowedUrls.find(
      (allowedUrl) =>
        extractNormalizedOriginFromUrl(allowedUrl) === normalizedRequestOrigin,
    );

    if (originMatch !== undefined) {
      return originMatch;
    }
  }

  if (candidates.refererUrl) {
    const normalizedRefererOrigin = extractNormalizedOriginFromUrl(
      candidates.refererUrl,
    );

    if (normalizedRefererOrigin !== null) {
      const refererMatch = allowedUrls.find(
        (allowedUrl) =>
          extractNormalizedOriginFromUrl(allowedUrl) ===
          normalizedRefererOrigin,
      );

      if (refererMatch !== undefined) {
        return refererMatch;
      }
    }
  }

  return defaultUrl;
}
