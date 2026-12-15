import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Estimate } from '../../entity/estimate.entity';
import { StoredFile } from '../../../files/entities/stored-file.entity';

@Entity('estimate_attachment')
@Unique('UQ_estimate_attachment_file', ['estimateId', 'fileId'])
export class EstimateAttachment {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'uuid' })
  estimateId!: string;

  @Index('IDX_estimate_attachment_fileId')
  @Column({ type: 'uuid' })
  fileId!: string;

  @Column({
    type: 'enum',
    enum: ['TRANSACTION', 'CONTRACT', 'UNKNOWN'],
    default: 'UNKNOWN',
  })
  purpose!: 'TRANSACTION' | 'CONTRACT' | 'UNKNOWN';

  @ManyToOne(() => Estimate, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({
    name: 'estimateId',
    foreignKeyConstraintName: 'FK_estimate_attachment_estimate',
  })
  estimate!: Estimate;

  @ManyToOne(() => StoredFile, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'fileId',
    foreignKeyConstraintName: 'FK_estimate_attachment_file',
  })
  file!: StoredFile;

  @CreateDateColumn()
  createdAt!: Date;
}
