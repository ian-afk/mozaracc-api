import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationMODIFYSTOREDFILENULLABLEUPBY1797220646453 implements MigrationInterface {
    name = 'MigrationMODIFYSTOREDFILENULLABLEUPBY1797220646453'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`stored_file\` CHANGE \`uploadedById\` \`uploadedById\` varchar(36) NULL`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`stored_file\` CHANGE \`uploadedById\` \`uploadedById\` varchar(36) NOT NULL`);
    }

}
