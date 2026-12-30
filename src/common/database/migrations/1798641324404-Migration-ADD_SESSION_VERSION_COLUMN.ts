import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDSESSIONVERSIONCOLUMN1798641324404 implements MigrationInterface {
    name = 'MigrationADDSESSIONVERSIONCOLUMN1798641324404'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` ADD \`sessionVersion\` int UNSIGNED NOT NULL DEFAULT '0'`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` DROP COLUMN \`sessionVersion\``);
    }

}
