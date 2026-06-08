import { taskRepository } from '../repositories/taskRepository';
import { activityLogRepository } from '../repositories/activityLogRepository';
import socketService from './socketService';
import { Task } from '../models/Task';

class TaskService {
  async getTasks(
    projectId: string,
    filters: { status?: string; priority?: string; assignee?: string; search?: string },
    page: number = 1,
    limit: number = 20
  ) {
    const skip = (page - 1) * limit;
    const tasks = await taskRepository.findTasks(projectId, filters, { skip, limit });
    const total = await taskRepository.countTasks(projectId, filters);

    return {
      tasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    };
  }

  async createTask(projectId: string, taskData: any, creatorId: string) {
    const status = taskData.status || 'Todo';
    
    // Find highest order in the specific status column to append at bottom
    const maxOrder = await taskRepository.getMaxOrderInColumn(projectId, status);
    const order = maxOrder + 1;

    const task = await taskRepository.create({
      ...taskData,
      project: projectId as any,
      creator: creatorId as any,
      order
    });

    const fullTask = await taskRepository.findById(task.id);

    // Create activity log
    const activityLog = await activityLogRepository.create({
      project: projectId as any,
      user: creatorId as any,
      action: 'TASK_CREATED',
      details: { taskTitle: task.title, status }
    });

    // Broadcast to Socket.io clients
    socketService.broadcastTaskUpdated(projectId, 'created', fullTask);
    socketService.broadcastActivityLogged(projectId, activityLog);

    return fullTask;
  }

  async updateTask(projectId: string, taskId: string, updateData: any, userId: string) {
    const originalTask = await taskRepository.findById(taskId);
    if (!originalTask || originalTask.project.toString() !== projectId) {
      const error: any = new Error('Task not found in this project.');
      error.statusCode = 404;
      throw error;
    }

    const updatedTask = await taskRepository.update(taskId, updateData);

    // Log Activity
    const activityLog = await activityLogRepository.create({
      project: projectId as any,
      user: userId as any,
      action: 'TASK_UPDATED',
      details: { taskTitle: updatedTask?.title }
    });

    // Broadcast
    socketService.broadcastTaskUpdated(projectId, 'updated', updatedTask);
    socketService.broadcastActivityLogged(projectId, activityLog);

    return updatedTask;
  }

  async deleteTask(projectId: string, taskId: string, userId: string) {
    const task = await taskRepository.findById(taskId);
    if (!task || task.project.toString() !== projectId) {
      const error: any = new Error('Task not found in this project.');
      error.statusCode = 404;
      throw error;
    }

    const { status, order: deletedOrder } = task;

    // Remove task
    await taskRepository.delete(taskId);

    // Adjust orders for remaining tasks in the same column to fill the gap
    const columnTasks = await taskRepository.findTasksInColumn(projectId, status);
    const updatedTasksList: { id: string; order: number }[] = [];

    columnTasks.forEach(t => {
      if (t.order > deletedOrder) {
        updatedTasksList.push({ id: t.id, order: t.order - 1 });
      }
    });

    if (updatedTasksList.length > 0) {
      await taskRepository.bulkUpdateOrders(updatedTasksList);
    }

    // Log Activity
    const activityLog = await activityLogRepository.create({
      project: projectId as any,
      user: userId as any,
      action: 'TASK_DELETED',
      details: { taskTitle: task.title }
    });

    // Broadcast
    socketService.broadcastTaskUpdated(projectId, 'deleted', { _id: taskId });
    socketService.broadcastActivityLogged(projectId, activityLog);

    return { success: true };
  }

  async moveTask(
    projectId: string, 
    taskId: string, 
    toStatus: string, 
    toOrder: number, 
    userId: string, 
    socketId?: string
  ) {
    const task = await taskRepository.findById(taskId);
    if (!task || task.project.toString() !== projectId) {
      const error: any = new Error('Task not found in this project.');
      error.statusCode = 404;
      throw error;
    }

    const fromStatus = task.status;
    const fromOrder = task.order;

    // Fetch all current tasks in project
    const projectTasks = await Task.find({ project: projectId }).sort({ order: 1 });

    // Filter tasks by column
    const sourceColumnTasks = projectTasks.filter(t => t.status === fromStatus && t._id.toString() !== taskId);
    const targetColumnTasks = fromStatus === toStatus
      ? sourceColumnTasks
      : projectTasks.filter(t => t.status === toStatus);

    const updatedTasksList: { id: string; order: number }[] = [];

    if (fromStatus === toStatus) {
      // Reordering in same column
      sourceColumnTasks.forEach(t => {
        let newOrder = t.order;
        if (fromOrder < toOrder) {
          // Dragged down
          if (t.order > fromOrder && t.order <= toOrder) {
            newOrder = t.order - 1;
          }
        } else {
          // Dragged up
          if (t.order >= toOrder && t.order < fromOrder) {
            newOrder = t.order + 1;
          }
        }
        if (newOrder !== t.order) {
          updatedTasksList.push({ id: t.id, order: newOrder });
        }
      });

      task.order = toOrder;
      updatedTasksList.push({ id: task.id, order: toOrder });
    } else {
      // Moving to different column
      // Decrement tasks below the deleted gap in source column
      sourceColumnTasks.forEach(t => {
        if (t.order > fromOrder) {
          updatedTasksList.push({ id: t.id, order: t.order - 1 });
        }
      });

      // Increment tasks at/below insertion index in target column
      targetColumnTasks.forEach(t => {
        if (t.order >= toOrder) {
          updatedTasksList.push({ id: t.id, order: t.order + 1 });
        }
      });

      task.status = toStatus as any;
      task.order = toOrder;
      updatedTasksList.push({ id: task.id, order: toOrder });
    }

    // Save batch updates to DB
    await taskRepository.bulkUpdateOrders(updatedTasksList);
    await task.save();

    // Log Activity
    const activityLog = await activityLogRepository.create({
      project: projectId as any,
      user: userId as any,
      action: 'TASK_MOVED',
      details: { 
        taskTitle: task.title, 
        fromStatus, 
        toStatus,
        fromOrder,
        toOrder
      }
    });

    // Load full projects tasks updated
    const finalTasks = await Task.find({ project: projectId })
      .populate('creator', 'name email')
      .populate('assignee', 'name email')
      .sort({ order: 1 });

    // Broadcast to Socket.io clients (except sender socket ID if provided)
    socketService.broadcastTaskMoved(projectId, {
      taskId: task.id,
      fromStatus,
      toStatus,
      updatedTasks: finalTasks
    }, socketId);

    socketService.broadcastActivityLogged(projectId, activityLog);

    return { task, updatedTasks: finalTasks };
  }
}

export const taskService = new TaskService();
export default taskService;
