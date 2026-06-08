import { Schema, model, Types } from 'mongoose';

export type TaskStatus = 'Todo' | 'In Progress' | 'In Review' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface ITask {
  _id?: Types.ObjectId | string;
  id?: string;
  title: string;
  description?: string;
  project: Types.ObjectId;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: Date;
  assignee?: Types.ObjectId | null;
  creator: Types.ObjectId;
  order: number;
  createdAt?: Date;
  updatedAt?: Date;
}

const TaskSchema = new Schema<ITask>({
  title: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  project: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
  status: { 
    type: String, 
    enum: ['Todo', 'In Progress', 'In Review', 'Done'], 
    default: 'Todo',
    index: true 
  },
  priority: { 
    type: String, 
    enum: ['Low', 'Medium', 'High'], 
    default: 'Medium' 
  },
  dueDate: { type: Date },
  assignee: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  creator: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  order: { type: Number, required: true, default: 0 }
}, {
  timestamps: true
});

// Text index for server-side search (title & description)
TaskSchema.index({ title: 'text', description: 'text' });
// Compound index for listing tasks inside projects sorted by order
TaskSchema.index({ project: 1, status: 1, order: 1 });

export const Task = model<ITask>('Task', TaskSchema);
