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
import { PRODUCTION_ENVIRONMENT } from '../common/constant/environment.constant.js';
import {
  CORS_WILDCARD,
  DEFAULT_THROTTLE_LIMIT,
  DEFAULT_THROTTLE_TTL_MS,
} from '../common/constant/security.constant.js';
import { parseCorsOrigins } from '../common/util/parse-cors-origins.util.js';

const DEFAULT_ENV_FILE_NAME = '.env';

type JwtExpiresInString = Exclude<
  NonNullable<JwtSignOptions['expiresIn']>,
  number
>;

function isJwtExpiresInString(value: string): value is JwtExpiresInString {
  return JWT_EXPIRES_IN_PATTERN.test(value);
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
