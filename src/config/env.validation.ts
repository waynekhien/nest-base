import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { JwtSignOptions } from '@nestjs/jwt';
import { z } from 'zod';
import {
  JWT_EXPIRES_IN_PATTERN,
  JWT_SECRET_MIN_LENGTH,
} from '../common/constant/auth.constant.js';
import {
  CORS_WILDCARD,
  DEFAULT_THROTTLE_LIMIT,
  DEFAULT_THROTTLE_TTL_MS,
} from '../common/constant/security.constant.js';

const DEFAULT_ENV_FILE_NAME = '.env';

type JwtExpiresInString = Exclude<
  NonNullable<JwtSignOptions['expiresIn']>,
  number
>;

function isJwtExpiresInString(value: string): value is JwtExpiresInString {
  return JWT_EXPIRES_IN_PATTERN.test(value);
}

const booleanFromEnv = z
  .union([z.boolean(), z.enum(['true', 'false', '1', '0'])])
  .transform((value) => value === true || value === 'true' || value === '1');

export const databaseConnectionEnvSchema = z.object({
  DB_HOST: z.string().min(1),
  DB_PORT: z.coerce.number().int().positive(),
  DB_USERNAME: z.string().min(1),
  DB_PASSWORD: z.string().min(1),
  DB_DATABASE: z.string().min(1),
  DB_SSL: booleanFromEnv.default(false),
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

    CORS_ORIGINS: z.string().trim().default(CORS_WILDCARD),
    SWAGGER_ENABLED: booleanFromEnv.optional(),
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
