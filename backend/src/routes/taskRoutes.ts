import { Router } from 'express';
import { taskController } from '../controllers/taskController';
import { requireRole } from '../middleware/rbacMiddleware';
import { validate } from '../middleware/validate';
import { CreateTaskSchema, UpdateTaskSchema, MoveTaskSchema } from '../validations/schemas';

// MergeParams is required to carry over the parent projectId parameter
const router = Router({ mergeParams: true });

router.get('/', requireRole(['Owner', 'Admin', 'Viewer']), taskController.list);
router.post('/', requireRole(['Owner', 'Admin']), validate(CreateTaskSchema), taskController.create);
router.put('/:taskId', requireRole(['Owner', 'Admin']), validate(UpdateTaskSchema), taskController.update);
router.put('/:taskId/move', requireRole(['Owner', 'Admin']), validate(MoveTaskSchema), taskController.move);
router.delete('/:taskId', requireRole(['Owner', 'Admin']), taskController.delete);

export default router;
