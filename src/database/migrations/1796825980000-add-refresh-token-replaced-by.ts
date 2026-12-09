import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRefreshTokenReplacedBy1796825980000
  implements MigrationInterface
{
  public readonly name = 'AddRefreshTokenReplacedBy1796825980000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" ADD "replacedByTokenId" uuid`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "refresh_tokens" DROP COLUMN "replacedByTokenId"`,
    );
  }
}
