import { Response, NextFunction } from 'express';
import { ProjectRequest } from '../middleware/rbacMiddleware';
import { activityLogRepository } from '../repositories/activityLogRepository';

class ActivityLogController {
  async getLogs(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId } = req.params;
      const { page, limit } = req.query;

      const pageNumber = parseInt(page as string) || 1;
      const limitNumber = parseInt(limit as string) || 30; // Limit feed items
      const skip = (pageNumber - 1) * limitNumber;

      const logs = await activityLogRepository.findByProject(projectId, { skip, limit: limitNumber });
      const total = await activityLogRepository.countByProject(projectId);

      return res.status(200).json({
        success: true,
        data: logs,
        pagination: {
          page: pageNumber,
          limit: limitNumber,
          total,
          pages: Math.ceil(total / limitNumber)
        }
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const activityLogController = new ActivityLogController();
export default activityLogController;
