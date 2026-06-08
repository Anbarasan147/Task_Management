import React, { useState } from 'react';
import { ITask, TaskStatus, TaskPriority, IUser } from '../../types';
import TaskCard from './TaskCard';
import {
  DndContext,
  useSensor,
  useSensors,
  PointerSensor,
  DragEndEvent,
  DragOverEvent
} from '@dnd-kit/core';
import {
  SortableContext,
  verticalListSortingStrategy
} from '@dnd-kit/sortable';
import { Plus, Search, Filter, Loader2, Sparkles, X, Calendar } from 'lucide-react';
import api from '../../services/api';

interface TaskBoardProps {
  projectId: string;
  tasks: ITask[];
  members: IUser[];
  userRole: string;
  onMoveTask: (taskId: string, toStatus: TaskStatus, toOrder: number) => void;
  onRefreshTasks: () => void;
}

const COLUMNS: TaskStatus[] = ['Todo', 'In Progress', 'In Review', 'Done'];

export const TaskBoard: React.FC<TaskBoardProps> = ({
  projectId,
  tasks,
  members,
  userRole,
  onMoveTask,
  onRefreshTasks
}) => {
  const canModify = userRole === 'Owner' || userRole === 'Admin';
  
  // Filtering states
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [assignee, setAssignee] = useState('');

  // Modal states
  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<ITask | null>(null);
  
  // Task form states
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [taskStatus, setTaskStatus] = useState<TaskStatus>('Todo');
  const [taskPriority, setTaskPriority] = useState<TaskPriority>('Medium');
  const [taskAssignee, setTaskAssignee] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  // DnD sensors config
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8 // Requires moving mouse 8px before dragging starts to allow clicking buttons
      }
    })
  );

  const handleOpenCreateModal = (status: TaskStatus) => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setTaskStatus(status);
    setTaskPriority('Medium');
    setTaskAssignee('');
    setDueDate('');
    setModalError(null);
    setIsTaskModalOpen(true);
  };

  const handleOpenEditModal = (task: ITask) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setTaskStatus(task.status);
    setTaskPriority(task.priority);
    setTaskAssignee(task.assignee ? (task.assignee._id || (task.assignee as any)) : '');
    setDueDate(task.dueDate ? new Date(task.dueDate).toISOString().substring(0, 10) : '');
    setModalError(null);
    setIsTaskModalOpen(true);
  };

  const handleTaskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setModalError(null);
    setModalLoading(true);

    const payload = {
      title,
      description,
      status: taskStatus,
      priority: taskPriority,
      assignee: taskAssignee || null,
      dueDate: dueDate || null
    };

    try {
      if (editingTask) {
        await api.put(`/api/projects/${projectId}/tasks/${editingTask._id}`, payload);
      } else {
        await api.post(`/api/projects/${projectId}/tasks`, payload);
      }
      onRefreshTasks();
      setIsTaskModalOpen(false);
    } catch (err: any) {
      console.error(err);
      setModalError(err.response?.data?.message || 'Failed to save task.');
    } finally {
      setModalLoading(false);
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (!window.confirm('Are you sure you want to delete this task?')) return;
    try {
      await api.delete(`/api/projects/${projectId}/tasks/${taskId}`);
      onRefreshTasks();
    } catch (err) {
      console.error('Failed to delete task', err);
    }
  };

  // Drag and Drop End handler
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || !canModify) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    // Find the dragged task
    const draggedTask = tasks.find(t => t._id === activeId);
    if (!draggedTask) return;

    let targetStatus: TaskStatus = draggedTask.status;
    let targetOrder = 0;

    // Check if dropping directly over a column container or over another task card
    const isColumn = COLUMNS.includes(overId as TaskStatus);

    if (isColumn) {
      targetStatus = overId as TaskStatus;
      // Drop at the end of the target column
      const inColumn = tasks.filter(t => t.status === targetStatus && t._id !== activeId);
      targetOrder = inColumn.length;
    } else {
      // Dropped over another card
      const targetTask = tasks.find(t => t._id === overId);
      if (targetTask) {
        targetStatus = targetTask.status;
        targetOrder = targetTask.order;

        // If dragging down within the same column, we place it exactly at targetOrder
        // If dragging into a different column, we also place at targetOrder
      }
    }

    // Only move if status changed or order changed
    if (draggedTask.status !== targetStatus || draggedTask.order !== targetOrder) {
      onMoveTask(activeId, targetStatus, targetOrder);
    }
  };

  // Perform client side search and filters
  const filteredTasks = tasks.filter(task => {
    const matchesSearch = search.trim() === '' || 
      task.title.toLowerCase().includes(search.toLowerCase()) || 
      (task.description && task.description.toLowerCase().includes(search.toLowerCase()));

    const matchesPriority = priority === '' || task.priority === priority;
    
    const matchesAssignee = assignee === '' || 
      (assignee === 'null' && !task.assignee) ||
      (task.assignee && (task.assignee._id === assignee || (task.assignee as any) === assignee));

    return matchesSearch && matchesPriority && matchesAssignee;
  });

  return (
    <div className="flex flex-col flex-1 h-full min-h-0">
      {/* Search and Filters Bar */}
      <div className="flex flex-wrap items-center gap-4 bg-darkCard/30 border border-slate-800/40 p-4 rounded-2xl mb-6 backdrop-blur-md">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2 rounded-xl glass-input text-xs"
          />
        </div>

        {/* Priority Filter */}
        <div className="flex items-center gap-2">
          <Filter className="w-3.5 h-3.5 text-slate-500" />
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="px-3 py-2 rounded-xl glass-input text-xs"
          >
            <option value="">All Priorities</option>
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>

        {/* Assignee Filter */}
        <div className="flex items-center gap-2">
          <select
            value={assignee}
            onChange={(e) => setAssignee(e.target.value)}
            className="px-3 py-2 rounded-xl glass-input text-xs"
          >
            <option value="">All Assignees</option>
            <option value="null">Unassigned</option>
            {members.map(m => (
              <option key={m._id} value={m._id}>{m.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Board Columns */}
      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 flex-1 min-h-0 overflow-y-auto pb-8">
          {COLUMNS.map(col => {
            const colTasks = filteredTasks
              .filter(t => t.status === col)
              .sort((a, b) => a.order - b.order);

            return (
              <div key={col} className="flex flex-col bg-darkCard/25 border border-slate-800/40 rounded-2xl p-4 min-h-[300px] md:min-h-0">
                {/* Column Header */}
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-800/40">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${
                      col === 'Todo' ? 'bg-amber-500' :
                      col === 'In Progress' ? 'bg-blue-500' :
                      col === 'In Review' ? 'bg-purple-500' : 'bg-emerald-500'
                    }`} />
                    <h3 className="font-bold text-slate-300 text-sm">{col}</h3>
                    <span className="bg-slate-800 text-slate-400 text-[10px] px-2 py-0.5 rounded-full font-semibold">
                      {colTasks.length}
                    </span>
                  </div>

                  {canModify && (
                    <button
                      onClick={() => handleOpenCreateModal(col)}
                      className="p-1 rounded-lg hover:bg-slate-800 text-slate-500 hover:text-slate-200 transition-colors"
                      title={`Add task to ${col}`}
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Column Body - Droppable area */}
                <SortableContext
                  id={col}
                  items={colTasks.map(t => t._id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div id={col} className="flex flex-col gap-3 flex-1 overflow-y-auto pr-1">
                    {colTasks.length > 0 ? (
                      colTasks.map(task => (
                        <TaskCard
                          key={task._id}
                          task={task}
                          canModify={canModify}
                          onEdit={handleOpenEditModal}
                          onDelete={handleDeleteTask}
                        />
                      ))
                    ) : (
                      <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-800/50 rounded-xl py-8 text-slate-600 text-xs">
                        Drop tasks here
                      </div>
                    )}
                  </div>
                </SortableContext>
              </div>
            );
          })}
        </div>
      </DndContext>

      {/* Task Creation / Editing Modal */}
      {isTaskModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/60 backdrop-blur-sm">
          <div className="glass w-full max-w-lg p-6 rounded-2xl border border-indigoBrand/25 shadow-2xl relative">
            <button
              onClick={() => setIsTaskModalOpen(false)}
              className="absolute right-4 top-4 text-slate-500 hover:text-slate-300 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <h2 className="text-lg font-bold text-slate-200 mb-6 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-indigo-400" />
              {editingTask ? 'Edit Task' : 'Add New Task'}
            </h2>

            {modalError && (
              <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-900/30 text-red-300 text-xs">
                {modalError}
              </div>
            )}

            <form onSubmit={handleTaskSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Task title"
                  required
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the task instructions..."
                  rows={3}
                  className="w-full px-4 py-2.5 rounded-xl glass-input text-xs resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Priority</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value as TaskPriority)}
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                  >
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Assignee</label>
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                  >
                    <option value="">Unassigned</option>
                    {members.map(m => (
                      <option key={m._id} value={m._id}>{m.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Column Status</label>
                  <select
                    value={taskStatus}
                    onChange={(e) => setTaskStatus(e.target.value as TaskStatus)}
                    className="w-full px-3 py-2.5 rounded-xl glass-input text-xs"
                  >
                    {COLUMNS.map(col => (
                      <option key={col} value={col}>{col}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800/40">
                <button
                  type="button"
                  onClick={() => setIsTaskModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalLoading}
                  className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigoBrand hover:bg-indigoBrand/90 font-semibold text-xs transition-colors disabled:opacity-50"
                >
                  {modalLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Save Task'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default TaskBoard;
