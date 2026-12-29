import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from '../../../module/user/entity/user.entity';

@Entity('refreshtokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User)
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({
    type: 'uuid',
  })
  userId!: string;

  @Index()
  @Column({ type: 'uuid' })
  tokenId!: string;

  @Column()
  tokenHash!: string;

  @Column({ nullable: true })
  device?: string;

  @Column({ nullable: true })
  ipAddress?: string;

  @Column({ type: 'timestamp' })
  expiresAt!: Date;

  @Column({ default: false })
  revoked!: boolean;

  @CreateDateColumn()
  createdAt!: Date;
}
