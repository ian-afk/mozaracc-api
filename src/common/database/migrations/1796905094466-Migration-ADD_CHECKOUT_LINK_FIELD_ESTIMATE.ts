import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDCHECKOUTLINKFIELDESTIMATE1796905094466 implements MigrationInterface {
    name = 'MigrationADDCHECKOUTLINKFIELDESTIMATE1796905094466'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate\` ADD \`checkoutLink\` varchar(255) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate\` DROP COLUMN \`checkoutLink\``);
    }

}
