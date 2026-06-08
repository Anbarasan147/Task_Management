export interface IUser {
  _id: string;
  name: string;
  email: string;
  createdAt: string;
  updatedAt: string;
}

export type ProjectRole = 'Owner' | 'Admin' | 'Viewer';

export interface IMember {
  user: IUser | string;
  role: ProjectRole;
}

export interface IProject {
  _id: string;
  name: string;
  description?: string;
  owner: IUser | string;
  members: IMember[];
  createdAt: string;
  updatedAt: string;
}

export type TaskStatus = 'Todo' | 'In Progress' | 'In Review' | 'Done';
export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface ITask {
  _id: string;
  title: string;
  description?: string;
  project: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  assignee?: IUser | null;
  creator: IUser | string;
  order: number;
  createdAt: string;
  updatedAt: string;
}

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
  _id: string;
  project: string;
  user: IUser;
  action: ActivityAction;
  details?: Record<string, any>;
  createdAt: string;
}
