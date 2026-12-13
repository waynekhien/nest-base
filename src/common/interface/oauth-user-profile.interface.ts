import type { OAuthProvider } from '../enum/oauth-provider.enum.js';

export interface OAuthUserProfile {
  provider: OAuthProvider;
  providerAccountId: string;
  email: string | null;
  emailVerified: boolean;
  name: string;
  avatarUrl?: string | null;
}
