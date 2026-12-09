import type { MigrationInterface, QueryRunner } from 'typeorm';

export class LimitUserDescriptionLength1796801534322
  implements MigrationInterface
{
  public readonly name = 'LimitUserDescriptionLength1796801534322';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "description" TYPE character varying(500) USING LEFT("description", 500)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "users" ALTER COLUMN "description" TYPE text`,
    );
  }
}
