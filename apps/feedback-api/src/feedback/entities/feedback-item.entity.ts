import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { FEEDBACK_STATUSES, type FeedbackStatus } from '../../common/types';
import { FeedbackEventEntity } from './feedback-event.entity';
import { DispatchJobEntity } from './dispatch-job.entity';

@Entity({ name: 'feedback_items' })
@Index(['appKey', 'pageUrl'])
export class FeedbackItemEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'app_key', type: 'varchar', length: 120 })
  appKey!: string;

  @Column({ name: 'page_url', type: 'varchar', length: 2048 })
  pageUrl!: string;

  @Column({ name: 'marker_x_percent', type: 'float8' })
  markerXPercent!: number;

  @Column({ name: 'marker_y', type: 'float8' })
  markerY!: number;

  @Column({ type: 'text' })
  comment!: string;

  @Column({ type: 'varchar', length: 32, default: FEEDBACK_STATUSES.submitted })
  status!: FeedbackStatus;

  @Column({ type: 'int4', default: 1 })
  version!: number;

  @Column({ name: 'created_by', type: 'varchar', length: 120 })
  createdBy!: string;

  @Column({ name: 'approved_by', type: 'varchar', length: 120, nullable: true })
  approvedBy?: string;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt?: Date;

  @Column({ name: 'dispatched_at', type: 'timestamptz', nullable: true })
  dispatchedAt?: Date;

  @Column({ name: 'element_payload', type: 'jsonb' })
  elementPayload!: Record<string, unknown>;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;

  @OneToMany(() => FeedbackEventEntity, (event) => event.item)
  events!: FeedbackEventEntity[];

  @OneToMany(() => DispatchJobEntity, (job) => job.item)
  jobs!: DispatchJobEntity[];
}
