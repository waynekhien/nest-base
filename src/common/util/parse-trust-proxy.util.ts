const NON_NEGATIVE_INTEGER_PATTERN = /^\d+$/;

export function parseTrustProxy(
  rawTrustProxy: string,
): boolean | number | string {
  const normalized = rawTrustProxy.trim();
  const lower = normalized.toLowerCase();

  if (normalized.length === 0 || lower === 'false') {
    return false;
  }

  if (lower === 'true') {
    return true;
  }

  if (NON_NEGATIVE_INTEGER_PATTERN.test(normalized)) {
    return Number(normalized);
  }

  return normalized;
}
