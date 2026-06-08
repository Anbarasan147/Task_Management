import { projectRepository } from '../repositories/projectRepository';
import { userRepository } from '../repositories/userRepository';
import { activityLogRepository } from '../repositories/activityLogRepository';
import socketService from './socketService';
import { ProjectRole } from '../models/Project';

class ProjectService {
  async createProject(name: string, description: string | undefined, ownerId: string) {
    const project = await projectRepository.create({
      name,
      description,
      owner: ownerId as any,
      members: [] // Owner is implicitly project member
    });

    // Create activity log
    await activityLogRepository.create({
      project: project._id,
      user: ownerId as any,
      action: 'PROJECT_CREATED',
      details: { projectName: project.name }
    });

    return project;
  }

  async getProjectsForUser(userId: string) {
    return projectRepository.findUserProjects(userId);
  }

  async getProjectDetails(projectId: string) {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }
    return project;
  }

  async addMemberToProject(
    projectId: string, 
    email: string, 
    role: 'Admin' | 'Viewer', 
    inviterId: string
  ) {
    const project = await projectRepository.findById(projectId);
    if (!project) {
      const error: any = new Error('Project not found.');
      error.statusCode = 404;
      throw error;
    }

    const invitee = await userRepository.findByEmail(email);
    if (!invitee) {
      const error: any = new Error(`User with email ${email} does not exist.`);
      error.statusCode = 404;
      throw error;
    }

    // Check if invitee is owner or already a member
    const isOwner = project.owner._id.toString() === invitee.id;
    const isAlreadyMember = project.members.some(m => m.user._id.toString() === invitee.id);

    if (isOwner || isAlreadyMember) {
      const error: any = new Error('User is already a member of this project.');
      error.statusCode = 400;
      throw error;
    }

    const updatedProject = await projectRepository.addMember(projectId, invitee.id, role);

    // Create activity log and broadcast
    const activityLog = await activityLogRepository.create({
      project: project._id,
      user: inviterId as any,
      action: 'MEMBER_ADDED',
      details: { memberName: invitee.name, role }
    });

    socketService.broadcastActivityLogged(projectId, activityLog);

    return updatedProject;
  }
}

export const projectService = new ProjectService();
export default projectService;
