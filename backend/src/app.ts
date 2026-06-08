import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import dotenv from 'dotenv';
import path from 'path';
import authRoutes from './routes/authRoutes';
import projectRoutes from './routes/projectRoutes';
import errorHandler from './middleware/errorHandler';

// Load environmental configuration
dotenv.config({ path: path.join(__dirname, '../.env') });

const app = express();

// Enable Cross-Origin requests with Credentials
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

// Mount API routers
app.use('/api/auth', authRoutes);
app.use('/api/projects', projectRoutes);

// Server health-check route
app.get('/api/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date(), message: 'Task management engine operational.' });
});

// Register global error handler middleware (must be registered last)
app.use(errorHandler);

export default app;
