import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserTokenVersion1796824920000 implements MigrationInterface {
  public readonly name = 'AddUserTokenVersion1796824920000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ADD "tokenVersion" integer NOT NULL DEFAULT 0`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "tokenVersion"`);
  }
}
