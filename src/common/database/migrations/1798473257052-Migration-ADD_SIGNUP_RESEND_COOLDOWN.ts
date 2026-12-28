import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDSIGNUPRESENDCOOLDOWN1798473257052 implements MigrationInterface {
    name = 'MigrationADDSIGNUPRESENDCOOLDOWN1798473257052'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`pending_signups\` ADD \`resendAvailableAt\` datetime(3) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`pending_signups\` DROP COLUMN \`resendAvailableAt\``);
    }

}
