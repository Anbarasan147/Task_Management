import { ActivityLog, IActivityLog } from '../models/ActivityLog';
import { Types } from 'mongoose';

class ActivityLogRepository {
  async create(logData: Partial<IActivityLog>) {
    const log = new ActivityLog(logData);
    await log.save();
    return log.populate('user', 'name email');
  }

  async findByProject(
    projectId: string, 
    options: { skip: number; limit: number }
  ) {
    return ActivityLog.find({ project: new Types.ObjectId(projectId) })
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(options.skip)
      .limit(options.limit);
  }

  async countByProject(projectId: string) {
    return ActivityLog.countDocuments({ project: new Types.ObjectId(projectId) });
  }
}

export const activityLogRepository = new ActivityLogRepository();
export default activityLogRepository;
