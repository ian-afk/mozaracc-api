import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDFIELDSERVICESESTIMATE1796694229660 implements MigrationInterface {
    name = 'MigrationADDFIELDSERVICESESTIMATE1796694229660'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate\` ADD \`coreServices\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`estimate\` ADD \`reportsNeeded\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`estimate\` ADD \`cfoServices\` text NULL`);
        await queryRunner.query(`ALTER TABLE \`estimate\` ADD \`clientAnnualRev\` enum ('UNDER 5 Million', '$5 Million to $15 Million', '$15 Million to $30 Million', 'Over $30M') NOT NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate\` DROP COLUMN \`clientAnnualRev\``);
        await queryRunner.query(`ALTER TABLE \`estimate\` DROP COLUMN \`cfoServices\``);
        await queryRunner.query(`ALTER TABLE \`estimate\` DROP COLUMN \`reportsNeeded\``);
        await queryRunner.query(`ALTER TABLE \`estimate\` DROP COLUMN \`coreServices\``);
    }

}
