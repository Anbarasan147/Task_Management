import { Task, ITask } from '../models/Task';
import { Types } from 'mongoose';

interface FindTasksQuery {
  project: Types.ObjectId;
  status?: string;
  priority?: string;
  assignee?: Types.ObjectId | null;
  $text?: { $search: string };
}

class TaskRepository {
  async findById(id: string) {
    return Task.findById(id)
      .populate('creator', 'name email')
      .populate('assignee', 'name email');
  }

  async findTasks(
    projectId: string,
    filters: { status?: string; priority?: string; assignee?: string; search?: string },
    options: { skip: number; limit: number }
  ) {
    const query: FindTasksQuery = { project: new Types.ObjectId(projectId) };

    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.priority) {
      query.priority = filters.priority;
    }
    if (filters.assignee) {
      query.assignee = filters.assignee === 'null' ? null : new Types.ObjectId(filters.assignee);
    }
    if (filters.search) {
      query.$text = { $search: filters.search };
    }

    return Task.find(query as any)
      .populate('creator', 'name email')
      .populate('assignee', 'name email')
      .sort(filters.search ? { score: { $meta: 'textScore' } } : { order: 1 })
      .skip(options.skip)
      .limit(options.limit);
  }

  async countTasks(
    projectId: string,
    filters: { status?: string; priority?: string; assignee?: string; search?: string }
  ) {
    const query: FindTasksQuery = { project: new Types.ObjectId(projectId) };

    if (filters.status) {
      query.status = filters.status;
    }
    if (filters.priority) {
      query.priority = filters.priority;
    }
    if (filters.assignee) {
      query.assignee = filters.assignee === 'null' ? null : new Types.ObjectId(filters.assignee);
    }
    if (filters.search) {
      query.$text = { $search: filters.search };
    }

    return Task.countDocuments(query as any);
  }

  async create(taskData: Partial<ITask>) {
    const task = new Task(taskData);
    return task.save();
  }

  async update(taskId: string, updateData: Partial<ITask>) {
    return Task.findByIdAndUpdate(taskId, updateData, { new: true })
      .populate('creator', 'name email')
      .populate('assignee', 'name email');
  }

  async delete(taskId: string) {
    return Task.findByIdAndDelete(taskId);
  }

  async findTasksInColumn(projectId: string, status: string) {
    return Task.find({ project: new Types.ObjectId(projectId), status })
      .sort({ order: 1 });
  }

  async getMaxOrderInColumn(projectId: string, status: string) {
    const lastTask = await Task.findOne({ project: new Types.ObjectId(projectId), status })
      .sort({ order: -1 })
      .select('order');
    return lastTask ? lastTask.order : -1;
  }

  async bulkUpdateOrders(taskOrders: { id: string; order: number }[]) {
    const operations = taskOrders.map(t => ({
      updateOne: {
        filter: { _id: new Types.ObjectId(t.id) },
        update: { $set: { order: t.order } }
      }
    }));
    return Task.bulkWrite(operations);
  }
}

export const taskRepository = new TaskRepository();
export default taskRepository;
