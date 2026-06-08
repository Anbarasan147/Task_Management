import React from 'react';
import { ITask } from '../../types';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Calendar, User, Trash2, Edit } from 'lucide-react';

interface TaskCardProps {
  task: ITask;
  canModify: boolean;
  onEdit: (task: ITask) => void;
  onDelete: (taskId: string) => void;
}

export const TaskCard: React.FC<TaskCardProps> = ({
  task,
  canModify,
  onEdit,
  onDelete
}) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging
  } = useSortable({ id: task._id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.3 : 1,
  };

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'High':
        return 'bg-red-500/10 border border-red-500/20 text-red-400';
      case 'Medium':
        return 'bg-blue-500/10 border border-blue-500/20 text-blue-400';
      default:
        return 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-400';
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return null;
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  const isOverdue = (dateStr?: string) => {
    if (!dateStr || task.status === 'Done') return false;
    return new Date(dateStr) < new Date();
  };

  // Helper to extract name initials
  const getInitials = (name?: string) => {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`glass p-4 rounded-xl flex flex-col justify-between border border-slate-800/60 ${isDragging ? 'z-50 shadow-2xl border-indigoBrand/50' : 'hover:border-slate-700/80'} transition-all`}
    >
      <div>
        <div className="flex items-start justify-between gap-2 mb-2">
          {/* Priority Tag */}
          <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${getPriorityStyle(task.priority)}`}>
            {task.priority}
          </span>

          {/* Drag Handle - only allow dragging if user can modify */}
          {canModify && (
            <div
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing text-slate-500 hover:text-slate-300 p-0.5 hover:bg-slate-800/40 rounded transition-colors"
            >
              <GripVertical className="w-4 h-4" />
            </div>
          )}
        </div>

        {/* Task Title */}
        <h4 className="font-semibold text-slate-200 text-sm line-clamp-1 mb-1">{task.title}</h4>
        
        {/* Task Description */}
        <p className="text-slate-400 text-xs line-clamp-2 mb-4 leading-relaxed">
          {task.description || 'No description provided.'}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-slate-800/40 pt-3 mt-auto">
        {/* Assignee & Date */}
        <div className="flex items-center gap-3">
          {/* Assignee avatar */}
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            {task.assignee ? (
              <div 
                title={task.assignee.name}
                className="w-6 h-6 rounded-full bg-indigoBrand/20 border border-indigoBrand/30 flex items-center justify-center text-[10px] font-bold text-indigo-300"
              >
                {getInitials(task.assignee.name)}
              </div>
            ) : (
              <div 
                title="Unassigned"
                className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-500"
              >
                <User className="w-3.5 h-3.5" />
              </div>
            )}
          </div>

          {/* Due Date */}
          {task.dueDate && (
            <div className={`flex items-center gap-1 text-[10px] ${isOverdue(task.dueDate) ? 'text-red-400 font-semibold' : 'text-slate-500'}`}>
              <Calendar className="w-3.5 h-3.5" />
              <span>{formatDate(task.dueDate)}</span>
            </div>
          )}
        </div>

        {/* Modify Actions */}
        {canModify && (
          <div className="flex items-center gap-1.5 opacity-0 hover:opacity-100 focus-within:opacity-100 group-hover:opacity-100 transition-opacity">
            <button
              onClick={() => onEdit(task)}
              className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-slate-300 transition-colors"
              title="Edit Task"
            >
              <Edit className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onDelete(task._id)}
              className="p-1 rounded hover:bg-slate-900 text-slate-500 hover:text-red-400 transition-colors"
              title="Delete Task"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
export default TaskCard;
