import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDREFRESHTOKENENTITY1798250431906 implements MigrationInterface {
    name = 'MigrationADDREFRESHTOKENENTITY1798250431906'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`refreshtokens\` (\`id\` uuid NOT NULL, \`userId\` uuid NOT NULL, \`tokenId\` uuid NOT NULL, \`tokenHash\` varchar(255) NOT NULL, \`device\` varchar(255) NULL, \`ipAddress\` varchar(255) NULL, \`expiresAt\` timestamp NOT NULL, \`revoked\` tinyint NOT NULL DEFAULT 0, \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), INDEX \`IDX_20b93b60aa30710575ba310e07\` (\`tokenId\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
        await queryRunner.query(`ALTER TABLE \`refreshtokens\` ADD CONSTRAINT \`FK_5e0a01181da36ecd50cacef092f\` FOREIGN KEY (\`userId\`) REFERENCES \`user\`(\`id\`) ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE \`refreshtokens\` DROP FOREIGN KEY \`FK_5e0a01181da36ecd50cacef092f\``);
        await queryRunner.query(`DROP INDEX \`IDX_20b93b60aa30710575ba310e07\` ON \`refreshtokens\``);
        await queryRunner.query(`DROP TABLE \`refreshtokens\``);
    }

}
