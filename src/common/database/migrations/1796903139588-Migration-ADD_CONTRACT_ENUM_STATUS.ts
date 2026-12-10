import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDCONTRACTENUMSTATUS1796903139588 implements MigrationInterface {
    name = 'MigrationADDCONTRACTENUMSTATUS1796903139588'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`contract\` CHANGE \`status\` \`status\` enum ('PENDING', 'FOR CONFIRMATION', 'APPROVED', 'SUBSCRIBED', 'CANCELLED') NOT NULL DEFAULT 'PENDING'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`contract\` CHANGE \`status\` \`status\` enum ('PENDING', 'FOR CONFIRMATION', 'SUBSCRIBED', 'CANCELLED') NOT NULL DEFAULT 'PENDING'`);
    }

}
