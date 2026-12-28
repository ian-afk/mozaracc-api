import { MigrationInterface, QueryRunner } from "typeorm";

export class MigrationADDPENDINGSIGNUPENTITY1798437096566 implements MigrationInterface {
    name = 'MigrationADDPENDINGSIGNUPENTITY1798437096566'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE \`pending_signups\` (\`id\` uuid NOT NULL, \`email\` varchar(254) NOT NULL, \`name\` varchar(255) NOT NULL, \`companyName\` varchar(255) NOT NULL, \`password\` varchar(255) NOT NULL, \`verificationCodeHash\` varchar(255) NOT NULL, \`expiresAt\` datetime(3) NOT NULL, \`codeSentAt\` datetime(3) NULL, \`verificationAttempts\` int UNSIGNED NOT NULL DEFAULT '0', \`createdAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6), \`updatedAt\` datetime(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6), UNIQUE INDEX \`UQ_pending_signups_email\` (\`email\`), INDEX \`IDX_pending_signups_expires_at\` (\`expiresAt\`), PRIMARY KEY (\`id\`)) ENGINE=InnoDB`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX \`IDX_pending_signups_expires_at\` ON \`pending_signups\``);
        await queryRunner.query(`DROP INDEX \`UQ_pending_signups_email\` ON \`pending_signups\``);
        await queryRunner.query(`DROP TABLE \`pending_signups\``);
    }

}
