import { MigrationInterface, QueryRunner } from 'typeorm';

export class MigrationADDUSERSTATUS1797839571729 implements MigrationInterface {
  name = 'MigrationADDUSERSTATUS1797839571729';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`user\` ADD \`status\` enum ('DELETED', 'DEACTIVATED', 'ACTIVE') NOT NULL DEFAULT 'ACTIVE'`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`status\``);
  }
}
