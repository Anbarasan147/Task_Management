import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from './authMiddleware';
import { Project, ProjectRole } from '../models/Project';

// Extend AuthenticatedRequest to pass project membership details
export interface ProjectRequest extends AuthenticatedRequest {
  projectRole?: ProjectRole;
  projectInstance?: any;
}

/**
 * Authorization middleware by project membership and roles
 */
export const requireRole = (allowedRoles: ProjectRole[]) => {
  return async (req: ProjectRequest, res: Response, next: NextFunction) => {
    const { projectId } = req.params;
    const userId = req.user?.id;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: 'Bad Request: Project identifier parameter is missing.'
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: 'Unauthorized: User authentication is required.'
      });
    }

    try {
      const project = await Project.findById(projectId);
      if (!project) {
        return res.status(404).json({
          success: false,
          message: 'Not Found: Project does not exist.'
        });
      }

      // Determine the user's role in this project
      let role: ProjectRole | null = null;
      if (project.owner.toString() === userId) {
        role = 'Owner';
      } else {
        const member = project.members.find(m => m.user.toString() === userId);
        if (member) {
          role = member.role;
        }
      }

      // User has no role mapping in this project
      if (!role) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: You do not have access to this project.'
        });
      }

      // User role is not authorized
      if (!allowedRoles.includes(role)) {
        return res.status(403).json({
          success: false,
          message: `Forbidden: Unauthorized role. Requires: [${allowedRoles.join(', ')}]`
        });
      }

      // Inject project data into the request
      req.projectRole = role;
      req.projectInstance = project;
      return next();
    } catch (error) {
      return next(error);
    }
  };
};

export default requireRole;
