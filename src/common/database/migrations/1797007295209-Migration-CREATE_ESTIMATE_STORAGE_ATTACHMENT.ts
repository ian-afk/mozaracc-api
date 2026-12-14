import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationCREATEESTIMATESTORAGEATTACHMENT1797007295209 implements MigrationInterface {
    name = 'MigrationCREATEESTIMATESTORAGEATTACHMENT1797007295209'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`stored_file\` (\`id\` uuid NOT NULL, \`storageKey\` varchar(255) NOT NULL, \`originalName\` varchar(255) NOT NULL, \`mimeType\` varchar(100) NOT NULL, \`size\` int UNSIGNED NOT NULL, \`sha256\` varchar(64) NOT NULL, \`uploadedById\` varchar(36) NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_stored_file_storageKey\` (\`storageKey\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`CREATE TABLE \`estimate_attachment\` (\`id\` uuid NOT NULL, \`estimateId\` uuid NOT NULL, \`fileId\` uuid NOT NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_estimate_attachment_fileId\` (\`fileId\`), UNIQUE INDEX \`UQ_estimate_attachment_file\` (\`estimateId\`, \`fileId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`estimate_attachment\` ADD CONSTRAINT \`FK_estimate_attachment_estimate\` FOREIGN KEY (\`estimateId\`) REFERENCES \`estimate\`(\`id\`) ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE \`estimate_attachment\` ADD CONSTRAINT \`FK_estimate_attachment_file\` FOREIGN KEY (\`fileId\`) REFERENCES \`stored_file\`(\`id\`) ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`estimate_attachment\` DROP FOREIGN KEY \`FK_estimate_attachment_file\``);
        await queryRunner.query(`ALTER TABLE \`estimate_attachment\` DROP FOREIGN KEY \`FK_estimate_attachment_estimate\``);
        await queryRunner.query(`DROP INDEX \`UQ_estimate_attachment_file\` ON \`estimate_attachment\``);
        await queryRunner.query(`DROP INDEX \`IDX_estimate_attachment_fileId\` ON \`estimate_attachment\``);
        await queryRunner.query(`DROP TABLE \`estimate_attachment\``);
        await queryRunner.query(`DROP INDEX \`UQ_stored_file_storageKey\` ON \`stored_file\``);
        await queryRunner.query(`DROP TABLE \`stored_file\``);
    }

}
