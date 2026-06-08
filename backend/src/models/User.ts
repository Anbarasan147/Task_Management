import { Schema, model, Types } from 'mongoose';

export interface IUser {
  _id?: Types.ObjectId | string;
  id?: string;
  name: string;
  email: string;
  password?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const UserSchema = new Schema<IUser>({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, index: true, lowercase: true, trim: true },
  password: { type: String, required: true },
}, {
  timestamps: true
});

export const User = model<IUser>('User', UserSchema);
