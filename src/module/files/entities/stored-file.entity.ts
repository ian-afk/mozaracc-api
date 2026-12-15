import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('stored_file')
export class StoredFile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('UQ_stored_file_storageKey', { unique: true })
  @Column({ type: 'varchar', length: 255 })
  storageKey!: string;

  @Column({ type: 'varchar', length: 255 })
  originalName!: string;

  @Column({ type: 'varchar', length: 100 })
  mimeType!: string;

  @Column({ type: 'int', unsigned: true })
  size!: number;

  @Column({ type: 'varchar', length: 64 })
  sha256!: string;

  @Column({ type: 'varchar', length: 36, nullable: true })
  uploadedById!: string | null;

  @Column({
    type: 'enum',
    enum: ['WEB_PRICING', 'PORTAL', 'UNKNOWN'],
    default: 'UNKNOWN',
  })
  source!: 'WEB_PRICING' | 'PORTAL' | 'UNKNOWN';

  @CreateDateColumn()
  createdAt!: Date;
}
