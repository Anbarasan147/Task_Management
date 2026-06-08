import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import { useSocket } from '../context/SocketContext';
import { useOptimisticTasks } from '../hooks/useOptimisticTasks';
import ProjectSelector from '../components/dashboard/ProjectSelector';
import Sidebar from '../components/sidebar/Sidebar';
import TaskBoard from '../components/dashboard/TaskBoard';
import AnalyticsWidget from '../components/dashboard/AnalyticsWidget';
import { IProject, ITask, TaskStatus } from '../types';
import { Loader2, KanbanSquare } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { socket } = useSocket();
  const queryClient = useQueryClient();
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  // 1. Fetch user's projects
  const { 
    data: projectsResponse, 
    isLoading: projectsLoading, 
    refetch: refetchProjects 
  } = useQuery({
    queryKey: ['projects'],
    queryFn: async () => {
      const { data } = await api.get('/api/projects');
      return data.data as IProject[];
    }
  });

  // 2. Fetch selected project details
  const { 
    data: projectDetails, 
    isLoading: detailsLoading, 
    refetch: refetchProjectDetails 
  } = useQuery({
    queryKey: ['project', selectedProjectId],
    queryFn: async () => {
      if (!selectedProjectId) return null;
      const { data } = await api.get(`/api/projects/${selectedProjectId}`);
      return data;
    },
    enabled: !!selectedProjectId
  });

  // 3. Fetch project tasks
  const { 
    data: tasks, 
    isLoading: tasksLoading, 
    refetch: refetchTasks 
  } = useQuery({
    queryKey: ['tasks', selectedProjectId],
    queryFn: async () => {
      if (!selectedProjectId) return [];
      const { data } = await api.get(`/api/projects/${selectedProjectId}/tasks`);
      return data.tasks as ITask[];
    },
    enabled: !!selectedProjectId
  });

  // 4. Hook up the Optimistic UI hook
  const { moveTask } = useOptimisticTasks(selectedProjectId || '');

  // 5. Connect Real-time socket events for general task updates
  useEffect(() => {
    if (!socket || !selectedProjectId) return;

    // Listen to task updates (creation, updates, deletion) by other users
    const handleTaskUpdated = ({ action, task }: { action: 'created' | 'updated' | 'deleted'; task: any }) => {
      queryClient.setQueryData<ITask[]>(['tasks', selectedProjectId], (prevTasks) => {
        if (!prevTasks) return [];
        if (action === 'created') {
          // Add if not already present
          if (prevTasks.some(t => t._id === task._id)) return prevTasks;
          return [...prevTasks, task].sort((a, b) => a.order - b.order);
        }
        if (action === 'updated') {
          return prevTasks.map(t => t._id === task._id ? task : t).sort((a, b) => a.order - b.order);
        }
        if (action === 'deleted') {
          return prevTasks.filter(t => t._id !== task._id);
        }
        return prevTasks;
      });
    };

    // Listen to real-time drag-and-drop movement events by other users
    const handleTaskMoved = ({ updatedTasks }: { updatedTasks: ITask[] }) => {
      // Direct cache updates for the room coordinates
      queryClient.setQueryData<ITask[]>(['tasks', selectedProjectId], updatedTasks);
    };

    socket.on('TASK_UPDATED', handleTaskUpdated);
    socket.on('TASK_MOVED', handleTaskMoved);

    return () => {
      socket.off('TASK_UPDATED', handleTaskUpdated);
      socket.off('TASK_MOVED', handleTaskMoved);
    };
  }, [socket, selectedProjectId, queryClient]);

  const handleSelectProject = (projectId: string) => {
    setSelectedProjectId(projectId);
  };

  const handleLeaveProject = () => {
    setSelectedProjectId(null);
  };

  const handleProjectCreated = (newProject: IProject) => {
    queryClient.setQueryData<IProject[]>(['projects'], (prev) => {
      if (!prev) return [newProject];
      return [newProject, ...prev];
    });
  };

  const handleMoveTask = (taskId: string, toStatus: TaskStatus, toOrder: number) => {
    if (!selectedProjectId) return;
    moveTask({
      taskId,
      projectId: selectedProjectId,
      toStatus,
      toOrder
    });
  };

  // Loading indicator for basic project state
  if (projectsLoading) {
    return (
      <div className="min-h-screen bg-darkBg text-slate-100 flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-indigoBrand" />
        <span className="ml-3 text-sm font-semibold">Loading workspaces...</span>
      </div>
    );
  }

  // Render workspace selection screen if no project is active
  if (!selectedProjectId) {
    return (
      <div className="min-h-screen bg-darkBg text-slate-100 py-12">
        <ProjectSelector
          projects={projectsResponse || []}
          selectedProjectId={null}
          onSelectProject={handleSelectProject}
          onProjectCreated={handleProjectCreated}
        />
      </div>
    );
  }

  const projectInfo = projectDetails?.data;
  const userRole = projectDetails?.userRole || 'Viewer';

  return (
    <div className="h-screen bg-darkBg text-slate-100 flex flex-col md:flex-row overflow-hidden">
      {projectInfo ? (
        <>
          {/* Main workspace display (Analytics + Tasks list board) */}
          <div className="flex-1 flex flex-col p-6 min-w-0 overflow-y-auto h-full">
            {/* Header */}
            <div className="flex items-center justify-between pb-4 mb-6 border-b border-slate-800/40">
              <h1 className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent flex items-center gap-2">
                <KanbanSquare className="w-5 h-5 text-indigo-400" />
                Collaborative Dashboard
              </h1>
              <span className="text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full bg-slate-800 text-indigo-300 border border-slate-700">
                Role: {userRole}
              </span>
            </div>

            {/* Recharts Analytics Widgets */}
            <AnalyticsWidget tasks={tasks || []} />

            {/* Board task columns */}
            {tasksLoading ? (
              <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                <Loader2 className="w-6 h-6 animate-spin mr-2" />
                Loading board...
              </div>
            ) : (
              <TaskBoard
                projectId={selectedProjectId}
                tasks={tasks || []}
                members={projectInfo.members.map((m: any) => m.user)}
                userRole={userRole}
                onMoveTask={handleMoveTask}
                onRefreshTasks={refetchTasks}
              />
            )}
          </div>

          {/* Left/Right settings sidebar, members, and real-time logs */}
          <Sidebar
            projectId={selectedProjectId}
            projectName={projectInfo.name}
            projectDescription={projectInfo.description}
            owner={projectInfo.owner}
            members={projectInfo.members}
            userRole={userRole}
            onLeaveProject={handleLeaveProject}
            onRefreshProject={refetchProjectDetails}
          />
        </>
      ) : (
        <div className="flex-1 flex items-center justify-center text-slate-400 text-sm">
          {detailsLoading ? (
            <div className="flex items-center gap-2">
              <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
              Loading project details...
            </div>
          ) : (
            'Failed to load project details.'
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
