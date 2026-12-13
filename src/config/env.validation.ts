import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { JwtSignOptions } from '@nestjs/jwt';
import { z } from 'zod';
import {
  AUTH_COOKIE_SAME_SITE,
  AUTH_COOKIE_SAME_SITE_VALUES,
  DEFAULT_AUTH_COOKIE_NAME,
  DEFAULT_AUTH_COOKIE_SAME_SITE,
  JWT_EXPIRES_IN_PATTERN,
  JWT_SECRET_MIN_LENGTH,
} from '../common/constant/auth.constant.js';
import {
  DEFAULT_OAUTH_STATE_COOKIE_NAME,
  OAUTH_STATE_SECRET_MIN_LENGTH,
} from '../common/constant/oauth.constant.js';
import { PRODUCTION_ENVIRONMENT } from '../common/constant/environment.constant.js';
import {
  CORS_WILDCARD,
  DEFAULT_THROTTLE_LIMIT,
  DEFAULT_THROTTLE_TTL_MS,
} from '../common/constant/security.constant.js';
import {
  normalizeOrigin,
  parseCorsOrigins,
} from '../common/util/parse-cors-origins.util.js';
import {
  isValidHttpUrl,
  parseOAuthFrontendCallbackUrls,
} from '../common/util/parse-oauth-callback-urls.util.js';

const DEFAULT_ENV_FILE_NAME = '.env';

type JwtExpiresInString = Exclude<
  NonNullable<JwtSignOptions['expiresIn']>,
  number
>;

function isJwtExpiresInString(value: string): value is JwtExpiresInString {
  return JWT_EXPIRES_IN_PATTERN.test(value);
}

interface OAuthEnvValidationInput {
  NODE_ENV: 'development' | 'production' | 'test';
  CORS_ORIGINS: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  OAUTH_STATE_SECRET?: string;
  OAUTH_FRONTEND_CALLBACK_URL?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_CALLBACK_URL?: string;
  GITHUB_CLIENT_ID?: string;
  GITHUB_CLIENT_SECRET?: string;
  GITHUB_CALLBACK_URL?: string;
}

const GOOGLE_OAUTH_ENV_FIELDS = [
  'GOOGLE_CLIENT_ID',
  'GOOGLE_CLIENT_SECRET',
  'GOOGLE_CALLBACK_URL',
] as const;

const GITHUB_OAUTH_ENV_FIELDS = [
  'GITHUB_CLIENT_ID',
  'GITHUB_CLIENT_SECRET',
  'GITHUB_CALLBACK_URL',
] as const;

type OAuthProviderEnvField =
  | (typeof GOOGLE_OAUTH_ENV_FIELDS)[number]
  | (typeof GITHUB_OAUTH_ENV_FIELDS)[number];

function validateOAuthProviderGroup(
  data: OAuthEnvValidationInput,
  fields: readonly OAuthProviderEnvField[],
  providerLabel: string,
  context: z.RefinementCtx,
): boolean {
  const configuredFields = fields.filter((field) => data[field] !== undefined);
  const isPartiallyConfigured =
    configuredFields.length > 0 && configuredFields.length < fields.length;

  if (isPartiallyConfigured) {
    for (const field of fields) {
      if (data[field] === undefined) {
        context.addIssue({
          code: 'custom',
          path: [field],
          message: `${field} is required when ${providerLabel} OAuth is configured`,
        });
      }
    }
  }

  return configuredFields.length > 0;
}

function validateHttpUrlField(
  value: string | undefined,
  fieldName: string,
  context: z.RefinementCtx,
): boolean {
  if (value === undefined) {
    return false;
  }

  if (!isValidHttpUrl(value)) {
    context.addIssue({
      code: 'custom',
      path: [fieldName],
      message: `${fieldName} must be a valid http or https URL`,
    });
    return false;
  }

  return true;
}

function validateFrontendCallbackUrlsField(
  rawValue: string | undefined,
  context: z.RefinementCtx,
): string[] {
  if (rawValue === undefined) {
    return [];
  }

  const parsedUrls = parseOAuthFrontendCallbackUrls(rawValue);

  if (parsedUrls.length === 0) {
    context.addIssue({
      code: 'custom',
      path: ['OAUTH_FRONTEND_CALLBACK_URL'],
      message:
        'OAUTH_FRONTEND_CALLBACK_URL must contain at least one valid http or https URL',
    });
    return [];
  }

  const invalidUrls = parsedUrls.filter((url) => !isValidHttpUrl(url));

  if (invalidUrls.length > 0) {
    context.addIssue({
      code: 'custom',
      path: ['OAUTH_FRONTEND_CALLBACK_URL'],
      message:
        'OAUTH_FRONTEND_CALLBACK_URL must contain only valid comma-separated http or https URLs',
    });
    return [];
  }

  return parsedUrls;
}

function validateOAuthEnvConfig(
  data: OAuthEnvValidationInput,
  context: z.RefinementCtx,
): void {
  const frontendCallbackUrls = validateFrontendCallbackUrlsField(
    data.OAUTH_FRONTEND_CALLBACK_URL,
    context,
  );
  validateHttpUrlField(
    data.GOOGLE_CALLBACK_URL,
    'GOOGLE_CALLBACK_URL',
    context,
  );
  validateHttpUrlField(
    data.GITHUB_CALLBACK_URL,
    'GITHUB_CALLBACK_URL',
    context,
  );

  if (data.OAUTH_STATE_SECRET !== undefined) {
    if (data.OAUTH_STATE_SECRET.length < OAUTH_STATE_SECRET_MIN_LENGTH) {
      context.addIssue({
        code: 'custom',
        path: ['OAUTH_STATE_SECRET'],
        message: `OAUTH_STATE_SECRET must be at least ${OAUTH_STATE_SECRET_MIN_LENGTH} characters`,
      });
    }

    if (
      data.OAUTH_STATE_SECRET === data.JWT_ACCESS_SECRET ||
      data.OAUTH_STATE_SECRET === data.JWT_REFRESH_SECRET
    ) {
      context.addIssue({
        code: 'custom',
        path: ['OAUTH_STATE_SECRET'],
        message:
          'OAUTH_STATE_SECRET must be different from JWT_ACCESS_SECRET and JWT_REFRESH_SECRET',
      });
    }
  }

  const hasGoogleProvider = validateOAuthProviderGroup(
    data,
    GOOGLE_OAUTH_ENV_FIELDS,
    'Google',
    context,
  );
  const hasGithubProvider = validateOAuthProviderGroup(
    data,
    GITHUB_OAUTH_ENV_FIELDS,
    'GitHub',
    context,
  );

  const hasAnyOAuthProvider = hasGoogleProvider || hasGithubProvider;

  if (hasAnyOAuthProvider) {
    if (data.OAUTH_STATE_SECRET === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['OAUTH_STATE_SECRET'],
        message: 'OAUTH_STATE_SECRET is required when OAuth is enabled',
      });
    }

    if (data.OAUTH_FRONTEND_CALLBACK_URL === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['OAUTH_FRONTEND_CALLBACK_URL'],
        message:
          'OAUTH_FRONTEND_CALLBACK_URL is required when OAuth is enabled',
      });
    }
  }

  if (
    data.NODE_ENV === PRODUCTION_ENVIRONMENT &&
    frontendCallbackUrls.length > 0
  ) {
    const parsedCorsOrigins = parseCorsOrigins(data.CORS_ORIGINS);
    if (Array.isArray(parsedCorsOrigins) && parsedCorsOrigins.length > 0) {
      const allowedOrigins = new Set(parsedCorsOrigins.map(normalizeOrigin));

      for (const callbackUrl of frontendCallbackUrls) {
        const callbackOrigin = normalizeOrigin(new URL(callbackUrl).origin);

        if (!allowedOrigins.has(callbackOrigin)) {
          context.addIssue({
            code: 'custom',
            path: ['OAUTH_FRONTEND_CALLBACK_URL'],
            message: `OAUTH_FRONTEND_CALLBACK_URL origin "${callbackOrigin}" must be included in CORS_ORIGINS in production`,
          });
        }
      }
    }
  }
}

function emptyStringToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim().length === 0) {
    return undefined;
  }

  return value;
}

const booleanFromEnv = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((value) => value === true || value === 'true' || value === '1');

const optionalBooleanFromEnv = z.preprocess(
  emptyStringToUndefined,
  booleanFromEnv.optional(),
);

const optionalNonEmptyStringFromEnv = z.preprocess(
  emptyStringToUndefined,
  z.string().trim().min(1).optional(),
);

export const databaseConnectionEnvSchema = z.object({
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive(),
  DB_USERNAME: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_DATABASE: z.string().min(1),
});

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'production', 'test']),
    PORT: z.coerce.number().int().positive(),

    ...databaseConnectionEnvSchema.shape,
    DB_SYNCHRONIZE: booleanFromEnv,

    JWT_ACCESS_SECRET: z.string().min(JWT_SECRET_MIN_LENGTH),
    JWT_ACCESS_EXPIRES_IN: z.string().trim().refine(isJwtExpiresInString, {
      message:
        'JWT_ACCESS_EXPIRES_IN must be a valid duration string (e.g. "15m", "1h", "1d")',
    }),

    JWT_REFRESH_SECRET: z.string().min(JWT_SECRET_MIN_LENGTH),
    JWT_REFRESH_EXPIRES_IN: z.string().trim().refine(isJwtExpiresInString, {
      message:
        'JWT_REFRESH_EXPIRES_IN must be a valid duration string (e.g. "7d", "30d")',
    }),

    AUTH_COOKIE_NAME: z
      .string()
      .trim()
      .min(1)
      .default(DEFAULT_AUTH_COOKIE_NAME),
    AUTH_COOKIE_SAME_SITE: z
      .enum(AUTH_COOKIE_SAME_SITE_VALUES)
      .default(DEFAULT_AUTH_COOKIE_SAME_SITE),
    AUTH_COOKIE_SECURE: optionalBooleanFromEnv,
    AUTH_COOKIE_DOMAIN: optionalNonEmptyStringFromEnv,

    CORS_ORIGINS: z.string().trim().default(CORS_WILDCARD),
    SWAGGER_ENABLED: optionalBooleanFromEnv,
    THROTTLE_TTL_MS: z.coerce
      .number()
      .int()
      .positive()
      .default(DEFAULT_THROTTLE_TTL_MS),
    THROTTLE_LIMIT: z.coerce
      .number()
      .int()
      .positive()
      .default(DEFAULT_THROTTLE_LIMIT),
    TRUST_PROXY: z.string().trim().default('false'),

    OAUTH_STATE_SECRET: optionalNonEmptyStringFromEnv,
    OAUTH_FRONTEND_CALLBACK_URL: optionalNonEmptyStringFromEnv,
    OAUTH_STATE_COOKIE_NAME: z.preprocess(
      emptyStringToUndefined,
      z.string().trim().min(1).default(DEFAULT_OAUTH_STATE_COOKIE_NAME),
    ),

    GOOGLE_CLIENT_ID: optionalNonEmptyStringFromEnv,
    GOOGLE_CLIENT_SECRET: optionalNonEmptyStringFromEnv,
    GOOGLE_CALLBACK_URL: optionalNonEmptyStringFromEnv,

    GITHUB_CLIENT_ID: optionalNonEmptyStringFromEnv,
    GITHUB_CLIENT_SECRET: optionalNonEmptyStringFromEnv,
    GITHUB_CALLBACK_URL: optionalNonEmptyStringFromEnv,
  })
  .superRefine((data, context) => {
    if (data.JWT_ACCESS_SECRET === data.JWT_REFRESH_SECRET) {
      context.addIssue({
        code: 'custom',
        path: ['JWT_REFRESH_SECRET'],
        message: 'JWT_REFRESH_SECRET must be different from JWT_ACCESS_SECRET',
      });
    }

    const resolvedCookieSecure =
      data.AUTH_COOKIE_SECURE ?? data.NODE_ENV === PRODUCTION_ENVIRONMENT;

    if (
      data.AUTH_COOKIE_SAME_SITE === AUTH_COOKIE_SAME_SITE.NONE &&
      !resolvedCookieSecure
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_COOKIE_SECURE'],
        message:
          'AUTH_COOKIE_SECURE must be true when AUTH_COOKIE_SAME_SITE is "none"',
      });
    }

    if (data.NODE_ENV === PRODUCTION_ENVIRONMENT) {
      const parsedCorsOrigins = parseCorsOrigins(data.CORS_ORIGINS);
      if (!Array.isArray(parsedCorsOrigins) || parsedCorsOrigins.length === 0) {
        context.addIssue({
          code: 'custom',
          path: ['CORS_ORIGINS'],
          message:
            'CORS_ORIGINS must explicitly list allowed origins in production when credentials are enabled',
        });
      }
    }

    validateOAuthEnvConfig(data, context);
  });

export type EnvConfig = z.infer<typeof envSchema>;
export type DatabaseConnectionEnvConfig = z.infer<
  typeof databaseConnectionEnvSchema
>;

export function loadEnvFileIfExists(
  envFilePath: string = resolve(process.cwd(), DEFAULT_ENV_FILE_NAME),
): void {
  if (existsSync(envFilePath)) {
    process.loadEnvFile(envFilePath);
  }
}

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);

  if (!parsed.success) {
    const formattedErrors = z.prettifyError(parsed.error);
    throw new Error(`Invalid environment variables:\n${formattedErrors}`);
  }

  return parsed.data;
}

export function validateDatabaseConnectionEnv(
  config: Record<string, unknown>,
): DatabaseConnectionEnvConfig {
  const parsed = databaseConnectionEnvSchema.safeParse(config);

  if (!parsed.success) {
    const formattedErrors = z.prettifyError(parsed.error);
    throw new Error(
      `Invalid database environment variables:\n${formattedErrors}`,
    );
  }

  return parsed.data;
}
