import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDFIELDSOURCEPURPOSEFORUPLOAD1797317708887 implements MigrationInterface {
    name = 'MigrationADDFIELDSOURCEPURPOSEFORUPLOAD1797317708887'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`stored_file\` ADD \`source\` enum ('WEB_PRICING', 'PORTAL', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN'`);
        await queryRunner.query(`ALTER TABLE \`estimate_attachment\` ADD \`purpose\` enum ('TRANSACTION', 'CONTRACT', 'UNKNOWN') NOT NULL DEFAULT 'UNKNOWN'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate_attachment\` DROP COLUMN \`purpose\``);
        await queryRunner.query(`ALTER TABLE \`stored_file\` DROP COLUMN \`source\``);
    }

}
