import React, { useState, useEffect } from 'react';
import { IUser, IActivityLog, ProjectRole } from '../../types';
import { useSocket } from '../../context/SocketContext';
import { useAuth } from '../../context/AuthContext';
import api from '../../services/api';
import { 
  Users, UserPlus, LogOut, Loader2, Sparkles, ClipboardList, Clock, 
  ChevronLeft, ChevronRight, CheckCircle2, RefreshCcw
} from 'lucide-react';

interface SidebarProps {
  projectId: string;
  projectName: string;
  projectDescription?: string;
  owner: IUser;
  members: { user: IUser; role: ProjectRole }[];
  userRole: string;
  onLeaveProject: () => void;
  onRefreshProject: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  projectId,
  projectName,
  projectDescription,
  owner,
  members,
  userRole,
  onLeaveProject,
  onRefreshProject
}) => {
  const { logout } = useAuth();
  const { socket } = useSocket();
  const canInvite = userRole === 'Owner' || userRole === 'Admin';

  // State
  const [logs, setLogs] = useState<IActivityLog[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<'Admin' | 'Viewer'>('Viewer');
  const [inviteLoading, setInviteLoading] = useState(false);
  const [inviteMessage, setInviteMessage] = useState<{ text: string; success: boolean } | null>(null);

  // Fetch initial activity logs
  const fetchLogs = async () => {
    try {
      setLogsLoading(true);
      const { data } = await api.get(`/api/projects/${projectId}/activities?limit=15`);
      if (data.success && data.data) {
        setLogs(data.data);
      }
    } catch (err) {
      console.error('Failed to load activity logs', err);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();

    if (!socket) return;

    // Join Socket project room
    socket.emit('join-project', projectId);

    // Listen for real-time activity logged broadcasts
    const handleActivityLogged = (newLog: IActivityLog) => {
      setLogs((prev) => [newLog, ...prev.slice(0, 14)]); // Keep maximum of 15 logs
    };

    socket.on('ACTIVITY_LOGGED', handleActivityLogged);

    return () => {
      socket.emit('leave-project', projectId);
      socket.off('ACTIVITY_LOGGED', handleActivityLogged);
    };
  }, [projectId, socket]);

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteMessage(null);
    setInviteLoading(true);

    try {
      const { data } = await api.post(`/api/projects/${projectId}/members`, {
        email: inviteEmail,
        role: inviteRole
      });

      if (data.success) {
        setInviteMessage({ text: 'Invited member successfully.', success: true });
        setInviteEmail('');
        onRefreshProject();
      }
    } catch (err: any) {
      setInviteMessage({
        text: err.response?.data?.message || 'Failed to add member.',
        success: false
      });
    } finally {
      setInviteLoading(false);
    }
  };

  const getLogMessage = (log: IActivityLog) => {
    const userName = log.user?.name || 'Someone';
    const details = log.details || {};

    switch (log.action) {
      case 'PROJECT_CREATED':
        return `${userName} created the project workspace.`;
      case 'MEMBER_ADDED':
        return `${userName} added ${details.memberName} as ${details.role}.`;
      case 'TASK_CREATED':
        return `${userName} created task "${details.taskTitle}".`;
      case 'TASK_UPDATED':
        return `${userName} updated task "${details.taskTitle}".`;
      case 'TASK_DELETED':
        return `${userName} deleted task "${details.taskTitle}".`;
      case 'TASK_MOVED':
        return `${userName} moved "${details.taskTitle}" from ${details.fromStatus} to ${details.toStatus}.`;
      default:
        return `${userName} performed an action.`;
    }
  };

  const getLogTime = (dateStr: string) => {
    const diffMs = new Date().getTime() - new Date(dateStr).getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <div className="flex flex-col md:flex-row h-full">
      {/* Left Settings & Members column */}
      <div className="w-full md:w-80 bg-darkCard/10 border-r border-slate-800/40 p-6 flex flex-col justify-between overflow-y-auto">
        <div className="space-y-8">
          {/* Project Details */}
          <div>
            <div className="flex items-center justify-between">
              <button
                onClick={onLeaveProject}
                className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300 font-semibold transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                Back to projects
              </button>
            </div>
            <h2 className="text-xl font-bold mt-4 text-slate-100">{projectName}</h2>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              {projectDescription || 'Collaborate together on your tasks.'}
            </p>
          </div>

          {/* Project Members */}
          <div className="border-t border-slate-800/30 pt-6">
            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-indigo-400" />
              Members ({members.length + 1})
            </h3>
            
            <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
              {/* Owner */}
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-indigoBrand/10 border border-indigoBrand/20 flex items-center justify-center font-semibold text-indigo-400 text-[10px]">
                    OW
                  </div>
                  <span className="text-slate-300 font-medium">{owner.name}</span>
                </div>
                <span className="text-slate-500 font-bold uppercase text-[9px] tracking-wide">Owner</span>
              </div>

              {/* Members */}
              {members.map((m, idx) => {
                const userObj = typeof m.user === 'object' && m.user ? m.user : null;
                const name = userObj?.name || 'Unknown User';
                const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

                return (
                  <div key={idx} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10px] text-slate-400">
                        {initials}
                      </div>
                      <span className="text-slate-300">{name}</span>
                    </div>
                    <span className="text-indigo-400 font-semibold uppercase text-[9px] tracking-wide">{m.role}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Add Members Form */}
          {canInvite && (
            <div className="border-t border-slate-800/30 pt-6">
              <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <UserPlus className="w-4 h-4 text-indigo-400" />
                Invite Member
              </h3>
              
              {inviteMessage && (
                <div className={`mb-3 p-2 rounded text-[10px] border ${
                  inviteMessage.success ? 'bg-emerald-950/20 border-emerald-900/30 text-emerald-400' : 'bg-red-950/20 border-red-900/30 text-red-400'
                }`}>
                  {inviteMessage.text}
                </div>
              )}

              <form onSubmit={handleInviteSubmit} className="space-y-3">
                <input
                  type="email"
                  placeholder="Invite email..."
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                  className="w-full px-3 py-2 rounded-xl glass-input text-xs"
                />
                
                <div className="flex gap-2">
                  <select
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as 'Admin' | 'Viewer')}
                    className="flex-1 px-2 py-1.5 rounded-xl glass-input text-xs"
                  >
                    <option value="Viewer">Viewer</option>
                    <option value="Admin">Admin</option>
                  </select>

                  <button
                    type="submit"
                    disabled={inviteLoading}
                    className="px-3 py-1.5 rounded-xl bg-indigoBrand hover:bg-indigoBrand/90 text-xs font-semibold transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    {inviteLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Invite'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* User Footer Profile & Logout */}
        <div className="border-t border-slate-800/40 pt-6 mt-8">
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 py-2 px-3 rounded-xl hover:bg-red-500/10 border border-transparent hover:border-red-500/20 text-slate-400 hover:text-red-400 transition-all font-semibold text-xs text-left"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Right Real-time Activity Logs Sidebar Column */}
      <div className="w-full md:w-80 bg-darkCard/5 border-l border-slate-800/40 p-6 flex flex-col overflow-y-auto">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider flex items-center gap-2">
            <ClipboardList className="w-4 h-4 text-indigo-400" />
            Activity Trail
          </h3>

          <button
            onClick={fetchLogs}
            disabled={logsLoading}
            className="text-slate-500 hover:text-indigo-400 p-1 hover:bg-slate-800/40 rounded transition-colors disabled:opacity-50"
            title="Refresh Logs"
          >
            <RefreshCcw className={`w-3.5 h-3.5 ${logsLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>

        {logsLoading && logs.length === 0 ? (
          <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
            <Loader2 className="w-5 h-5 animate-spin mr-2" />
            Loading trail...
          </div>
        ) : logs.length > 0 ? (
          <div className="flex-1 space-y-4 pr-1 overflow-y-auto">
            {logs.map((log) => (
              <div key={log._id} className="text-xs border-l-2 border-indigoBrand/30 pl-3 py-1 relative">
                <div className="absolute w-2 h-2 rounded-full bg-indigoBrand -left-[5px] top-2" />
                <p className="text-slate-300 leading-normal">{getLogMessage(log)}</p>
                <span className="flex items-center gap-1 text-[9px] text-slate-500 mt-1">
                  <Clock className="w-3 h-3" />
                  {getLogTime(log.createdAt || '')}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-600 text-xs text-center">
            No activity logged yet. Add or move tasks to start recording.
          </div>
        )}
      </div>
    </div>
  );
};
export default Sidebar;
