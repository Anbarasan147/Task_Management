import { Response, NextFunction } from 'express';
import { ProjectRequest } from '../middleware/rbacMiddleware';
import { projectService } from '../services/projectService';
import { AuthenticatedRequest } from '../middleware/authMiddleware';

class ProjectController {
  async create(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { name, description } = req.body;
      const ownerId = req.user?.id;

      if (!ownerId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      const project = await projectService.createProject(name, description, ownerId);
      return res.status(201).json({ success: true, data: project });
    } catch (error) {
      return next(error);
    }
  }

  async list(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      const projects = await projectService.getProjectsForUser(userId);
      return res.status(200).json({ success: true, data: projects });
    } catch (error) {
      return next(error);
    }
  }

  async getDetails(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId } = req.params;
      const project = await projectService.getProjectDetails(projectId);
      return res.status(200).json({
        success: true,
        data: project,
        userRole: req.projectRole
      });
    } catch (error) {
      return next(error);
    }
  }

  async addMember(req: ProjectRequest, res: Response, next: NextFunction) {
    try {
      const { projectId } = req.params;
      const { email, role } = req.body;
      const inviterId = req.user?.id;

      if (!inviterId) {
        return res.status(401).json({ success: false, message: 'Authorization required.' });
      }

      const updatedProject = await projectService.addMemberToProject(projectId, email, role, inviterId);
      return res.status(200).json({
        success: true,
        data: updatedProject,
        message: 'Project membership updated successfully.'
      });
    } catch (error) {
      return next(error);
    }
  }
}

export const projectController = new ProjectController();
export default projectController;
