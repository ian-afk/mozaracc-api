import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDCODEEXPIRESATFIELD1798440476725 implements MigrationInterface {
    name = 'MigrationADDCODEEXPIRESATFIELD1798440476725'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`pending_signups\` ADD \`codeExpiresAt\` datetime(3) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`pending_signups\` DROP COLUMN \`codeExpiresAt\``);
    }

}
