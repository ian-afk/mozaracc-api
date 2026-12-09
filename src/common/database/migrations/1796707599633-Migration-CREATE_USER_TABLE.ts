import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationCREATEUSERTABLE1796707599633 implements MigrationInterface {
    name = 'MigrationCREATEUSERTABLE1796707599633'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`user\` (\`id\` uuid NOT NULL, \`email\` varchar(255) NOT NULL, \`name\` varchar(255) NOT NULL, \`companyName\` varchar(255) NOT NULL, \`password\` varchar(255) NOT NULL, \`userRole\` varchar(255) NOT NULL, \`createdByUserId\` uuid NULL, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_users_email\` (\`email\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`user\` ADD CONSTRAINT \`FK_ce8dcfd52a96e20ea0a8a509683\` FOREIGN KEY (\`createdByUserId\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`user\` DROP FOREIGN KEY \`FK_ce8dcfd52a96e20ea0a8a509683\``);
        await queryRunner.query(`DROP INDEX \`UQ_users_email\` ON \`user\``);
        await queryRunner.query(`DROP TABLE \`user\``);
    }

}
