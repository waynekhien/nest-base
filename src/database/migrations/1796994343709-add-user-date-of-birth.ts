import type { MigrationInterface, QueryRunner } from 'typeorm';

export class AddUserDateOfBirth1796994343709 implements MigrationInterface {
  public readonly name = 'AddUserDateOfBirth1796994343709';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" ADD "dateOfBirth" date`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "users" DROP COLUMN "dateOfBirth"`);
  }
}
