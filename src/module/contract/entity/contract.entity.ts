import {
  AfterInsert,
  AfterLoad,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { formatGenId } from '../../../utils/formatter-genid.utils';

import { Estimate } from '../../estimate/entity/estimate.entity';
import { User } from '../../user/entity/user.entity';
import { contractStatus } from '../enums/contract-status.enum';

@Entity('contract')
export class Contract {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'int',
    generated: 'increment',
    unique: true,
    update: false,
  })
  contractGenId!: number;

  contractNo!: string;

  @AfterLoad()
  @AfterInsert()
  setFormattedContractNo(): void {
    if (this.contractGenId !== undefined) {
      this.contractNo = formatGenId('MZC', this.contractGenId);
    }
  }

  @OneToOne(() => Estimate, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'estimateId' })
  estimate!: Estimate;

  @Column({ type: 'varchar' })
  estimateId!: string;

  @ManyToOne(() => User, {
    nullable: true,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({ name: 'clientId' })
  client!: User | null;

  @Column({ type: 'uuid', nullable: true })
  clientId!: string | null;

  @Column({ type: 'varchar', nullable: true })
  issuedDocumentKey!: string | null;

  @Column({ type: 'varchar', nullable: true })
  signedDocumentKey!: string | null;

  @Column({
    type: 'enum',
    enum: contractStatus,
    enumName: 'contract-status',
    default: contractStatus.PENDING,
  })
  status!: contractStatus;

  @Column({ type: 'timestamp', nullable: true })
  sentAt!: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt!: Date | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
