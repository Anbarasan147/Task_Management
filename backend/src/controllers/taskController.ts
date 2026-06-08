import { Response, NextFunction } from 'express';
import { ProjectRequest } from '../middleware/rbacMiddleware';
import { taskService } from '../services/taskService';

class TaskController {
  async list(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId } = req.params;
      const { status, priority, assignee, search, page, limit } = req.query;

      const pageNumber = parseInt(page as string) || 1;
      const limitNumber = parseInt(limit as string) || 50; // default large limit to show board tasks or support boards lists

      const filters = {
        status: status as string,
        priority: priority as string,
        assignee: assignee as string,
        search: search as string
      };

      const result = await taskService.getTasks(projectId, filters, pageNumber, limitNumber);
      return res.status(200).json({ success: true, ...result });
    } catch (error) {
      return next(error);
    }
  }

  async create(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId } = req.params;
      const creatorId = req.user?.id;

      if (!creatorId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      const task = await taskService.createTask(projectId, req.body, creatorId);
      return res.status(201).json({ success: true, data: task });
    } catch (error) {
      return next(error);
    }
  }

  async update(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId, taskId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      const task = await taskService.updateTask(projectId, taskId, req.body, userId);
      return res.status(200).json({ success: true, data: task });
    } catch (error) {
      return next(error);
    }
  }

  async delete(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId, taskId } = req.params;
      const userId = req.user?.id;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      await taskService.deleteTask(projectId, taskId, userId);
      return res.status(200).json({ success: true, message: 'Task deleted successfully.' });
    } catch (error) {
      return next(error);
    }
  }

  async move(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId, taskId } = req.params;
      const { status, order } = req.body;
      const userId = req.user?.id;
      
      // Grab client-side socket ID to optionally skip echo broadcasts
      const socketId = req.headers['x-socket-id'] as string;

      if (!userId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      const result = await taskService.moveTask(projectId, taskId, status, order, userId, socketId);
      return res.status(200).json({
        success: true,
        data: result.task,
        updatedTasks: result.updatedTasks
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const taskController = new TaskController();
export default taskController;
