import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FeedbackItemEntity } from './feedback-item.entity';

@Entity({ name: 'dispatch_jobs' })
@Index(['status', 'nextAttemptAt'])
export class DispatchJobEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => FeedbackItemEntity, (item) => item.jobs, {
    onDelete: 'CASCADE',
  })
  item!: FeedbackItemEntity;

  @Column({ type: 'varchar', length: 32, default: 'pending' })
  status!: 'pending' | 'succeeded' | 'failed';

  @Column({
    name: 'idempotency_key',
    type: 'varchar',
    length: 255,
    unique: true,
  })
  idempotencyKey!: string;

  @Column({ type: 'int4', default: 0 })
  attempts!: number;

  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError?: string;

  @Column({
    name: 'next_attempt_at',
    type: 'timestamptz',
    default: () => 'CURRENT_TIMESTAMP',
  })
  nextAttemptAt!: Date;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
