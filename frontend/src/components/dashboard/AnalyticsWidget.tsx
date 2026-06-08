import React from 'react';
import { ITask } from '../../types';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { BarChart3, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

interface AnalyticsWidgetProps {
  tasks: ITask[];
}

const COLORS = {
  'Todo': '#f59e0b',       // Amber
  'In Progress': '#3b82f6', // Blue
  'In Review': '#8b5cf6',   // Purple
  'Done': '#10b981',        // Emerald
};

const PRIORITY_COLORS = {
  'Low': '#10b981',
  'Medium': '#3b82f6',
  'High': '#ef4444'
};

export const AnalyticsWidget: React.FC<AnalyticsWidgetProps> = ({ tasks }) => {
  const total = tasks.length;

  // Status distributions
  const todoCount = tasks.filter(t => t.status === 'Todo').length;
  const inProgressCount = tasks.filter(t => t.status === 'In Progress').length;
  const inReviewCount = tasks.filter(t => t.status === 'In Review').length;
  const doneCount = tasks.filter(t => t.status === 'Done').length;

  const statusData = [
    { name: 'Todo', value: todoCount, color: COLORS.Todo },
    { name: 'In Progress', value: inProgressCount, color: COLORS['In Progress'] },
    { name: 'In Review', value: inReviewCount, color: COLORS['In Review'] },
    { name: 'Done', value: doneCount, color: COLORS.Done }
  ].filter(d => d.value > 0);

  // Overdue calculations
  const overdueCount = tasks.filter(t => {
    if (t.status === 'Done' || !t.dueDate) return false;
    return new Date(t.dueDate) < new Date();
  }).length;

  // Priorities distributions
  const prioritiesData = [
    { name: 'Low', count: tasks.filter(t => t.priority === 'Low').length, fill: PRIORITY_COLORS.Low },
    { name: 'Medium', count: tasks.filter(t => t.priority === 'Medium').length, fill: PRIORITY_COLORS.Medium },
    { name: 'High', count: tasks.filter(t => t.priority === 'High').length, fill: PRIORITY_COLORS.High },
  ];

  const completionRate = total > 0 ? Math.round((doneCount / total) * 100) : 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      {/* Metric 1: Total */}
      <div className="glass p-5 rounded-2xl flex items-center justify-between">
        <div>
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Total Tasks</span>
          <span className="text-3xl font-bold block mt-1">{total}</span>
        </div>
        <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 rounded-xl">
          <BarChart3 className="w-6 h-6" />
        </div>
      </div>

      {/* Metric 2: Completed */}
      <div className="glass p-5 rounded-2xl flex items-center justify-between">
        <div>
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Completed</span>
          <span className="text-3xl font-bold block mt-1 text-emerald-400">{doneCount}</span>
          <span className="text-slate-500 text-xs">{completionRate}% Completion</span>
        </div>
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
          <CheckCircle2 className="w-6 h-6" />
        </div>
      </div>

      {/* Metric 3: Overdue */}
      <div className="glass p-5 rounded-2xl flex items-center justify-between">
        <div>
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">Overdue</span>
          <span className="text-3xl font-bold block mt-1 text-rose-400">{overdueCount}</span>
          <span className="text-slate-500 text-xs">Awaiting action</span>
        </div>
        <div className={`p-3 rounded-xl ${overdueCount > 0 ? 'bg-rose-500/10 border border-rose-500/20 text-rose-400' : 'bg-slate-500/10 border border-slate-500/20 text-slate-400'}`}>
          <AlertCircle className="w-6 h-6" />
        </div>
      </div>

      {/* Metric 4: Active Progress */}
      <div className="glass p-5 rounded-2xl flex items-center justify-between">
        <div>
          <span className="text-slate-400 text-xs font-semibold uppercase tracking-wider block">In Progress</span>
          <span className="text-3xl font-bold block mt-1 text-blue-400">{inProgressCount}</span>
          <span className="text-slate-500 text-xs">Currently active</span>
        </div>
        <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded-xl">
          <Clock className="w-6 h-6" />
        </div>
      </div>

      {/* Charts Row */}
      {total > 0 && (
        <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Status Pie Chart */}
          <div className="glass p-5 rounded-2xl flex flex-col items-center">
            <h3 className="text-sm font-semibold text-slate-300 self-start mb-4">Task Status Distribution</h3>
            {statusData.length > 0 ? (
              <div className="w-full h-44 flex items-center justify-center">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={75}
                      paddingAngle={4}
                      dataKey="value"
                    >
                      {statusData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px' }}
                      itemStyle={{ color: '#fff' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                {/* Custom Legend */}
                <div className="flex flex-col gap-2 ml-4 self-center">
                  {statusData.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2 text-xs text-slate-400">
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span>{entry.name}: {entry.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <span className="text-slate-500 text-xs my-auto">No metrics to display.</span>
            )}
          </div>

          {/* Priority Bar Chart */}
          <div className="glass p-5 rounded-2xl">
            <h3 className="text-sm font-semibold text-slate-300 mb-4">Priority Breakdowns</h3>
            <div className="w-full h-44">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={prioritiesData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip
                    contentStyle={{ background: '#111827', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '10px' }}
                    labelStyle={{ color: '#94a3b8', fontSize: 11 }}
                    itemStyle={{ color: '#fff', fontSize: 12 }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={35}>
                    {prioritiesData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
export default AnalyticsWidget;
