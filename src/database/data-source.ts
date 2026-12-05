import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import {
  loadEnvFileIfExists,
  validateDatabaseConnectionEnv,
} from '../config/env.validation.js';

loadEnvFileIfExists();

const databaseEnv = validateDatabaseConnectionEnv(process.env);

const entitiesPattern = join(
  import.meta.dirname,
  '..',
  'common',
  'entity',
  '*.entity.js',
).replaceAll('\\', '/');

const migrationsPattern = join(
  import.meta.dirname,
  'migrations',
  '*.js',
).replaceAll('\\', '/');

export const appDataSource = new DataSource({
  type: 'postgres',
  host: databaseEnv.DB_HOST,
  port: databaseEnv.DB_PORT,
  username: databaseEnv.DB_USERNAME,
  password: databaseEnv.DB_PASSWORD,
  database: databaseEnv.DB_DATABASE,
  ssl: databaseEnv.DB_SSL,
  entities: [entitiesPattern],
  migrations: [migrationsPattern],
  synchronize: false,
});
