import { MigrationInterface, QueryRunner } from 'typeorm';

export class MigrationREPLACEESTIMATEATTACHMENTSWITHCOUNT1797430911656 implements MigrationInterface {
  name = 'MigrationREPLACEESTIMATEATTACHMENTSWITHCOUNT1797430911656';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`estimate\` ADD \`attachmentCounts\` tinyint UNSIGNED NOT NULL DEFAULT '0'`,
    );
    await queryRunner.query(`
            UPDATE estimate
            INNER JOIN (
                SELECT estimateId, COUNT(DISTINCT purpose) AS occupiedSlots
                FROM estimate_attachment
                WHERE purpose IN ('TRANSACTION', 'CONTRACT')
                GROUP BY estimateId
            ) AS slots ON slots.estimateId = estimate.id
            SET estimate.attachmentCounts = slots.occupiedSlots,
                estimate.updatedAt = estimate.updatedAt
        `);
    await queryRunner.query(
      `ALTER TABLE \`estimate\` DROP COLUMN \`attachments\``,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE \`estimate\` DROP COLUMN \`attachmentCounts\``,
    );
    await queryRunner.query(
      `ALTER TABLE \`estimate\` ADD \`attachments\` text NULL`,
    );
  }
}
