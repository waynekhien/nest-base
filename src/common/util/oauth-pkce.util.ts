import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

export function generateRandomBase64UrlToken(byteLength: number): string {
  return randomBytes(byteLength).toString('base64url');
}

export function derivePkceCodeChallenge(codeVerifier: string): string {
  return createHash('sha256').update(codeVerifier).digest('base64url');
}

export function isSafeEqualString(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, 'utf8');
  const rightBuffer = Buffer.from(right, 'utf8');

  if (leftBuffer.length !== rightBuffer.length) {
    return false;
  }

  return timingSafeEqual(leftBuffer, rightBuffer);
}
