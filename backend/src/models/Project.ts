import { Schema, model, Types } from 'mongoose';

export type ProjectRole = 'Owner' | 'Admin' | 'Viewer';

export interface IMember {
  user: Types.ObjectId;
  role: ProjectRole;
}

export interface IProject {
  _id?: Types.ObjectId | string;
  id?: string;
  name: string;
  description?: string;
  owner: Types.ObjectId;
  members: IMember[];
  createdAt?: Date;
  updatedAt?: Date;
}

const MemberSchema = new Schema<IMember>({
  user: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  role: { 
    type: String, 
    enum: ['Owner', 'Admin', 'Viewer'], 
    required: true, 
    default: 'Viewer' 
  }
}, { _id: false });

const ProjectSchema = new Schema<IProject>({
  name: { type: String, required: true, trim: true },
  description: { type: String, trim: true },
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  members: [MemberSchema]
}, {
  timestamps: true
});

// Index for listing projects a user belongs to
ProjectSchema.index({ 'members.user': 1 });

export const Project = model<IProject>('Project', ProjectSchema);
