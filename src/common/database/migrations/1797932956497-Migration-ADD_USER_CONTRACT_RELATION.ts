import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDUSERCONTRACTRELATION1797932956497 implements MigrationInterface {
    name = 'MigrationADDUSERCONTRACTRELATION1797932956497'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`contract\` ADD \`clientId\` uuid NULL`);
        await queryRunner.query(`ALTER TABLE \`contract\` ADD CONSTRAINT \`FK_549fe94002a48f41e53ae210830\` FOREIGN KEY (\`clientId\`) REFERENCES \`user\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`contract\` DROP FOREIGN KEY \`FK_549fe94002a48f41e53ae210830\``);
        await queryRunner.query(`ALTER TABLE \`contract\` DROP COLUMN \`clientId\``);
    }

}
