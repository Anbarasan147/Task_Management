import { Project, IProject } from '../models/Project';
import { Types } from 'mongoose';

class ProjectRepository {
  async findById(id: string) {
    return Project.findById(id)
      .populate('owner', 'name email')
      .populate('members.user', 'name email');
  }

  async findUserProjects(userId: string) {
    return Project.find({
      $or: [
        { owner: new Types.ObjectId(userId) },
        { 'members.user': new Types.ObjectId(userId) }
      ]
    })
      .populate('owner', 'name email')
      .sort({ updatedAt: -1 });
  }

  async create(projectData: Partial<IProject>) {
    const project = new Project(projectData);
    return project.save();
  }

  async addMember(
    projectId: string, 
    memberUserId: string, 
    role: 'Admin' | 'Viewer'
  ) {
    return Project.findByIdAndUpdate(
      projectId,
      {
        $push: { members: { user: new Types.ObjectId(memberUserId), role } }
      },
      { new: true }
    )
      .populate('owner', 'name email')
      .populate('members.user', 'name email');
  }
}

export const projectRepository = new ProjectRepository();
export default projectRepository;
