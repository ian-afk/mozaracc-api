import {
  AfterInsert,
  AfterLoad,
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Softwares } from '../enums/softwares.enum';
import {
  CfoServicesEnum,
  ClientAnnualRevenueEnum,
  CoreServiceEnum,
  ReportServicesEnum,
} from '../enums/pricing-services.enum';
import { formatGenId } from '../../../utils/formatter-genid.utils';

@Entity('estimate')
export class Estimate {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({
    type: 'int',
    generated: 'increment',
    unique: true,
    update: false,
  })
  estimateGenId!: number;

  estimateNo!: string;

  @AfterLoad()
  @AfterInsert()
  setFormattedEstimateNo(): void {
    if (this.estimateGenId !== undefined) {
      this.estimateNo = formatGenId('ESTI', this.estimateGenId);
    }
  }

  @Column({
    type: 'varchar',
    length: 255,
  })
  name!: string;

  @Column({
    type: 'varchar',
    length: 255,
  })
  industry!: string;

  @Column({
    type: 'enum',
    enumName: 'software_enum',
    enum: Softwares,
  })
  software!: Softwares;

  @Column({
    type: 'int',
    unsigned: true,
  })
  noOfTransaction!: number;

  @Column({
    type: 'tinyint',
    unsigned: true,
    default: 0,
  })
  attachmentCounts!: number;

  @Column({
    type: 'simple-json',
    nullable: true,
  })
  coreServices?: CoreServiceEnum[] | [];

  @Column({
    type: 'simple-json',
    nullable: true,
  })
  reportsNeeded?: ReportServicesEnum[] | [];

  @Column({
    type: 'simple-json',
    nullable: true,
  })
  cfoServices?: CfoServicesEnum[] | [];

  @Column({
    type: 'enum',
    enumName: 'client_ann_rev',
    enum: ClientAnnualRevenueEnum,
    nullable: true,
  })
  clientAnnualRev?: ClientAnnualRevenueEnum | null;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
  })
  price!: string;

  @Column({ type: 'varchar', nullable: true })
  checkoutLink?: string | null;

  @Column({
    type: 'varchar',
    length: 50,
    default: 'PENDING',
  })
  status!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
