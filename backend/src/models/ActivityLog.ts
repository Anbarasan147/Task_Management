import { Schema, model, Types } from 'mongoose';

export type ActivityAction = 
  | 'PROJECT_CREATED' 
  | 'PROJECT_UPDATED' 
  | 'MEMBER_ADDED' 
  | 'MEMBER_REMOVED'
  | 'TASK_CREATED' 
  | 'TASK_UPDATED' 
  | 'TASK_DELETED' 
  | 'TASK_MOVED';

export interface IActivityLog {
  _id?: Types.ObjectId | string;
  id?: string;
  project: Types.ObjectId | string;
  user: Types.ObjectId | string;
  action: ActivityAction;
  details?: Record<string, any>;
  createdAt?: Date;
}

const ActivityLogSchema = new Schema<IActivityLog>({
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  action: { 
    type: String, 
    enum: [
      'PROJECT_CREATED', 'PROJECT_UPDATED', 'MEMBER_ADDED', 'MEMBER_REMOVED',
      'TASK_CREATED', 'TASK_UPDATED', 'TASK_DELETED', 'TASK_MOVED'
    ], 
    required: true 
  },
  details: { type: Schema.Types.Mixed },
}, {
  timestamps: { createdAt: true, updatedAt: false }
});

// Index for fast query of activity logs by project and date
ActivityLogSchema.index({ project: 1, createdAt: -1 });

export const ActivityLog = model<IActivityLog>('ActivityLog', ActivityLogSchema);
