import { z } from 'zod';

export const RegisterSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long').max(50),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long').max(100)
});

export const LoginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export const CreateProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(100),
  description: z.string().max(500).optional()
});

export const AddMemberSchema = z.object({
  email: z.string().email('Invalid email address'),
  role: z.enum(['Admin', 'Viewer'], { errorMap: () => ({ message: 'Role must be Admin or Viewer' }) })
});

export const CreateTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required').max(150),
  description: z.string().max(1000).optional(),
  status: z.enum(['Todo', 'In Progress', 'In Review', 'Done']).default('Todo'),
  priority: z.enum(['Low', 'Medium', 'High']).default('Medium'),
  dueDate: z.string().datetime({ precision: 3 }).or(z.string().date()).optional().nullable(),
  assignee: z.string().nullable().optional() // MongoDB User ObjectId
});

export const UpdateTaskSchema = CreateTaskSchema.partial();

export const MoveTaskSchema = z.object({
  status: z.enum(['Todo', 'In Progress', 'In Review', 'Done']),
  order: z.number().int().nonnegative('Order index must be a non-negative integer')
});
