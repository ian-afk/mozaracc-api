import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationCREATEESTIMATETABLE1796490580438 implements MigrationInterface {
    name = 'MigrationCREATEESTIMATETABLE1796490580438'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`estimate\` (\`id\` uuid NOT NULL, \`estimateGenId\` int NOT NULL AUTO_INCREMENT, \`name\` varchar(255) NOT NULL, \`industry\` varchar(255) NOT NULL, \`software\` enum ('QuickBooks', 'Xero', 'FreshBooks', 'Wave', 'Other') NOT NULL, \`noOfTransaction\` int UNSIGNED NOT NULL, \`attachments\` text NULL, \`price\` decimal(12,2) NOT NULL, \`status\` varchar(50) NOT NULL DEFAULT 'PENDING', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`IDX_5b0b395f93476d6af7f84ab397\` (\`estimateGenId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_5b0b395f93476d6af7f84ab397\` ON \`estimate\``);
        await queryRunner.query(`DROP TABLE \`estimate\``);
    }

}
