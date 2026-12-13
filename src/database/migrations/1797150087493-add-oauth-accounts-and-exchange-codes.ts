import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddOauthAccountsAndExchangeCodes1797150087493
  implements MigrationInterface
{
  public readonly name = 'AddOauthAccountsAndExchangeCodes1797150087493';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TYPE "public"."oauth_accounts_provider_enum" AS ENUM('google', 'github')`,
    );
    await queryRunner.query(`
      CREATE TABLE "oauth_accounts" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "provider" "public"."oauth_accounts_provider_enum" NOT NULL,
        "providerAccountId" character varying(255) NOT NULL,
        "providerEmail" character varying(255),
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_oauth_accounts_user_provider" UNIQUE ("userId", "provider"),
        CONSTRAINT "UQ_oauth_accounts_provider_account" UNIQUE ("provider", "providerAccountId"),
        CONSTRAINT "PK_710a81523f515b78f894e33bb10" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_4c22f13249ce02f89dc6d226e9" ON "oauth_accounts" ("userId")`,
    );
    await queryRunner.query(`
      CREATE TABLE "oauth_exchange_codes" (
        "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
        "userId" uuid NOT NULL,
        "provider" "public"."oauth_accounts_provider_enum" NOT NULL,
        "codeHash" character varying(64) NOT NULL,
        "expiresAt" TIMESTAMP WITH TIME ZONE NOT NULL,
        "consumedAt" TIMESTAMP WITH TIME ZONE,
        "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
        CONSTRAINT "UQ_ac5c784b8eff90bcd08bdf2a623" UNIQUE ("codeHash"),
        CONSTRAINT "PK_2b677c32a85365fb35083ab47e5" PRIMARY KEY ("id")
      )
    `);
    await queryRunner.query(
      `CREATE INDEX "IDX_8d538c1f37c25369f67e29c8c7" ON "oauth_exchange_codes" ("userId")`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_48bb9228d725fb083b59fd4ecb" ON "oauth_exchange_codes" ("expiresAt")`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "password" DROP NOT NULL`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "hasPassword" boolean GENERATED ALWAYS AS ("password" IS NOT NULL) STORED NOT NULL`,
    );
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "typeorm_metadata" (
        "type" character varying NOT NULL,
        "database" character varying,
        "schema" character varying,
        "table" character varying,
        "name" character varying,
        "value" text
      )
    `);
    await queryRunner.query(
      `INSERT INTO "typeorm_metadata"("database", "schema", "table", "type", "name", "value") VALUES (current_database(), $1, $2, $3, $4, $5)`,
      ['public', 'users', 'GENERATED_COLUMN', 'hasPassword', '"password" IS NOT NULL'],
    );
    await queryRunner.query(
      `ALTER TABLE "users" ADD "emailVerifiedAt" TIMESTAMP WITH TIME ZONE`,
    );
    await queryRunner.query(`
      ALTER TABLE "oauth_accounts"
      ADD CONSTRAINT "FK_4c22f13249ce02f89dc6d226e9c"
      FOREIGN KEY ("userId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
    await queryRunner.query(`
      ALTER TABLE "oauth_exchange_codes"
      ADD CONSTRAINT "FK_8d538c1f37c25369f67e29c8c70"
      FOREIGN KEY ("userId") REFERENCES "users"("id")
      ON DELETE CASCADE ON UPDATE NO ACTION
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "oauth_exchange_codes" DROP CONSTRAINT "FK_8d538c1f37c25369f67e29c8c70"`,
    );
    await queryRunner.query(
      `ALTER TABLE "oauth_accounts" DROP CONSTRAINT "FK_4c22f13249ce02f89dc6d226e9c"`,
    );
    await queryRunner.query(
      `ALTER TABLE "users" DROP COLUMN "emailVerifiedAt"`,
    );
    await queryRunner.query(
      `DELETE FROM "typeorm_metadata" WHERE "type" = $1 AND "name" = $2 AND "database" = current_database() AND "schema" = $3 AND "table" = $4`,
      ['GENERATED_COLUMN', 'hasPassword', 'public', 'users'],
    );
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "hasPassword"`);
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "password" SET NOT NULL`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_48bb9228d725fb083b59fd4ecb"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_8d538c1f37c25369f67e29c8c7"`,
    );
    await queryRunner.query(`DROP TABLE "oauth_exchange_codes"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_4c22f13249ce02f89dc6d226e9"`,
    );
    await queryRunner.query(`DROP TABLE "oauth_accounts"`);
    await queryRunner.query(
      `DROP TYPE "public"."oauth_accounts_provider_enum"`,
    );
  }
}
