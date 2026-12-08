import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationMODIFYESTIMATECLIENTREVNULLABLE1796694730299 implements MigrationInterface {
    name = 'MigrationMODIFYESTIMATECLIENTREVNULLABLE1796694730299'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate\` CHANGE \`clientAnnualRev\` \`clientAnnualRev\` enum ('UNDER 5 Million', '$5 Million to $15 Million', '$15 Million to $30 Million', 'Over $30M') NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate\` CHANGE \`clientAnnualRev\` \`clientAnnualRev\` enum ('UNDER 5 Million', '$5 Million to $15 Million', '$15 Million to $30 Million', 'Over $30M') NOT NULL`);
    }

}
