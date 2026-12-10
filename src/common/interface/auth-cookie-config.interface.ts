import type { AuthCookieSameSite } from '../constant/auth.constant.js';

export interface AuthCookieConfig {
  name: string;
  path: string;
  sameSite: AuthCookieSameSite;
  secure: boolean;
  domain?: string;
}
