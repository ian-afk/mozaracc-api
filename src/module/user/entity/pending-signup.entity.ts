import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('pending_signups')
export class PendingSignup {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('UQ_pending_signups_email', { unique: true })
  @Column({ type: 'varchar', length: 254 })
  email!: string;

  @Column({ type: 'varchar' })
  name!: string;

  @Column({ type: 'varchar' })
  companyName!: string;

  @Column({ type: 'varchar', select: false })
  password!: string;

  @Column({ type: 'varchar', select: false })
  verificationCodeHash!: string;

  @Index('IDX_pending_signups_expires_at')
  @Column({ type: 'datetime', precision: 3 })
  expiresAt!: Date;

  @Column({ type: 'datetime', precision: 3, nullable: true })
  codeExpiresAt!: Date | null;

  @Column({ type: 'datetime', precision: 3, nullable: true })
  resendAvailableAt!: Date | null;

  @Column({ type: 'datetime', precision: 3, nullable: true })
  codeSentAt!: Date | null;

  @Column({ type: 'int', unsigned: true, default: 0 })
  verificationAttempts!: number;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
