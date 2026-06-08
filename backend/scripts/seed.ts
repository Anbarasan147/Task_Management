import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import path from 'path';
import { User } from '../src/models/User';
import { Project } from '../src/models/Project';
import { Task } from '../src/models/Task';
import { ActivityLog } from '../src/models/ActivityLog';

dotenv.config({ path: path.join(__dirname, '../.env') });

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/taskmanager';

async function seed() {
  try {
    console.log('Connecting to database:', MONGO_URI);
    await mongoose.connect(MONGO_URI);
    console.log('Connected to MongoDB.');

    // Clear existing data
    console.log('Clearing old collections...');
    await User.deleteMany({});
    await Project.deleteMany({});
    await Task.deleteMany({});
    await ActivityLog.deleteMany({});

    // Create user
    console.log('Creating demo user...');
    const hashedPassword = await bcrypt.hash('password123', 10);
    const demoUser = await User.create({
      name: 'Demo Engineer',
      email: 'demo@example.com',
      password: hashedPassword
    });
    console.log(`User created: ${demoUser.email} (password: password123)`);

    // Create Project
    console.log('Creating demo project...');
    const demoProject = await Project.create({
      name: 'Acme SaaS Platform',
      description: 'Building the next-generation micro-frontend platform',
      owner: demoUser._id,
      members: [
        { user: demoUser._id, role: 'Owner' }
      ]
    });
    console.log(`Project created: ${demoProject.name}`);

    // Create 10 Tasks distributed across columns
    console.log('Creating 10 tasks distributed across Todo, In Progress, In Review, Done...');
    const taskData = [
      // Todo (3 tasks)
      { title: 'Setup Docker compose files', description: 'Enable multi-container orchestrations for local development.', status: 'Todo', priority: 'High', order: 0 },
      { title: 'Configure Zod validation schemas', description: 'Create request body validations for project and task endpoints.', status: 'Todo', priority: 'Medium', order: 1 },
      { title: 'Design responsive charts widgets', description: 'Build visually striking dashboard analytics using Recharts.', status: 'Todo', priority: 'Low', order: 2 },
      
      // In Progress (3 tasks)
      { title: 'Implement JWT Auth flow', description: 'Setup httpOnly cookie-based JWT flow for sessions.', status: 'In Progress', priority: 'High', order: 0 },
      { title: 'Build Socket.io broadcasting service', description: 'Coordinate TASK_MOVED and ACTIVITY_LOGGED events.', status: 'In Progress', priority: 'High', order: 1 },
      { title: 'Write drag-and-drop boards wrapper', description: 'Assemble columns with @dnd-kit/sortable contexts.', status: 'In Progress', priority: 'Medium', order: 2 },

      // In Review (2 tasks)
      { title: 'Add RBAC authorization middlewares', description: 'Protect routes depending on User, Admin, and Viewer scopes.', status: 'In Review', priority: 'High', order: 0 },
      { title: 'Configure text index on MongoDB', description: 'Allow case-insensitive server-side search across task titles.', status: 'In Review', priority: 'Low', order: 1 },

      // Done (2 tasks)
      { title: 'Design database schemas', description: 'Detail User, Project, Task, and ActivityLog models.', status: 'Done', priority: 'High', order: 0 },
      { title: 'Initialize project folders structure', description: 'Establish clean backend/ and frontend/ layout.', status: 'Done', priority: 'Low', order: 1 },
    ];

    for (const t of taskData) {
      await Task.create({
        ...t,
        project: demoProject._id,
        creator: demoUser._id,
        assignee: demoUser._id
      });
    }
    console.log('Tasks created successfully.');

    // Log Activity
    console.log('Logging project creation activity...');
    await ActivityLog.create({
      project: demoProject._id,
      user: demoUser._id,
      action: 'PROJECT_CREATED',
      details: { projectName: demoProject.name }
    });
    console.log('Activity log entry added.');

    console.log('Data Seeding successfully finished!');
  } catch (error) {
    console.error('Seeding error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('Database connection closed.');
    process.exit(0);
  }
}

seed();
