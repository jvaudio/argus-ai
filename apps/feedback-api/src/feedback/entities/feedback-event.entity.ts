import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FeedbackItemEntity } from './feedback-item.entity';

@Entity({ name: 'feedback_events' })
export class FeedbackEventEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => FeedbackItemEntity, (item) => item.events, {
    onDelete: 'CASCADE',
  })
  item!: FeedbackItemEntity;

  @Column({ name: 'event_type', type: 'varchar', length: 32 })
  eventType!: string;

  @Column({ name: 'actor_id', type: 'varchar', length: 120, nullable: true })
  actorId?: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;
}
