import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationCREATECONTRACTTABLE1796901675196 implements MigrationInterface {
    name = 'MigrationCREATECONTRACTTABLE1796901675196'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`contract\` (\`id\` uuid NOT NULL, \`contractGenId\` int NOT NULL AUTO_INCREMENT, \`estimateId\` uuid NOT NULL, \`issuedDocumentKey\` varchar(255) NULL, \`signedDocumentKey\` varchar(255) NULL, \`status\` enum ('PENDING', 'FOR CONFIRMATION', 'SUBSCRIBED', 'CANCELLED') NOT NULL DEFAULT 'PENDING', \`sentAt\` timestamp NULL, \`cancelledAt\` timestamp NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_bff4fbc02d5da053f11065d388\` (\`contractGenId\`), UNIQUE INDEX \`REL_a8ca08eecee94064475bb2c57a\` (\`estimateId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`contract\` ADD CONSTRAINT \`FK_a8ca08eecee94064475bb2c57a7\` FOREIGN KEY (\`estimateId\`) REFERENCES \`estimate\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`contract\` DROP FOREIGN KEY \`FK_a8ca08eecee94064475bb2c57a7\``);
        await queryRunner.query(`DROP INDEX \`REL_a8ca08eecee94064475bb2c57a\` ON \`contract\``);
        await queryRunner.query(`DROP INDEX \`IDX_bff4fbc02d5da053f11065d388\` ON \`contract\``);
        await queryRunner.query(`DROP TABLE \`contract\``);
    }

}
