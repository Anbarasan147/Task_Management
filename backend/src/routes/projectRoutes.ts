import { Router } from 'express';
import { projectController } from '../controllers/projectController';
import { activityLogController } from '../controllers/activityLogController';
import { authMiddleware } from '../middleware/authMiddleware';
import { requireRole } from '../middleware/rbacMiddleware';
import { validate } from '../middleware/validate';
import { CreateProjectSchema, AddMemberSchema } from '../validations/schemas';
import taskRoutes from './taskRoutes';

const router = Router();

// Secure all project endpoints with authMiddleware
router.use(authMiddleware);

router.post('/', validate(CreateProjectSchema), projectController.create);
router.get('/', projectController.list);
router.get('/:projectId', requireRole(['Owner', 'Admin', 'Viewer']), projectController.getDetails);
router.post('/:projectId/members', requireRole(['Owner', 'Admin']), validate(AddMemberSchema), projectController.addMember);
router.get('/:projectId/activities', requireRole(['Owner', 'Admin', 'Viewer']), activityLogController.getLogs);

// Nest the task routers under the relative project path
router.use('/:projectId/tasks', taskRoutes);

export default router;
