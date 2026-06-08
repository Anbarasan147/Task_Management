import React, { useState } from 'react';
import { IProject } from '../../types';
import api from '../../services/api';
import { FolderPlus, Loader2, FolderKanban, ChevronRight, FileText } from 'lucide-react';

interface ProjectSelectorProps {
  projects: IProject[];
  selectedProjectId: string | null;
  onSelectProject: (projectId: string) => void;
  onProjectCreated: (project: IProject) => void;
}

export const ProjectSelector: React.FC<ProjectSelectorProps> = ({
  projects,
  selectedProjectId,
  onSelectProject,
  onProjectCreated
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setLoading(true);

    try {
      const { data } = await api.post('/api/projects', { name, description });
      if (data.success && data.data) {
        onProjectCreated(data.data);
        onSelectProject(data.data._id);
        setName('');
        setDescription('');
        setIsCreating(false);
      }
    } catch (err: any) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to create project.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-400 to-blue-400 bg-clip-text text-transparent flex items-center gap-3">
            <FolderKanban className="w-8 h-8 text-indigo-400" />
            Your Projects
          </h1>
          <p className="text-slate-400 text-sm mt-1">Select a workspace or create a new one to start collaborating.</p>
        </div>

        {!isCreating && (
          <button
            onClick={() => setIsCreating(true)}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigoBrand hover:bg-indigoBrand/90 font-semibold text-sm transition-all duration-200"
          >
            <FolderPlus className="w-4 h-4" />
            Create Project
          </button>
        )}
      </div>

      {isCreating ? (
        <div className="glass p-6 rounded-2xl border border-indigoBrand/20 max-w-xl">
          <h2 className="text-lg font-bold text-slate-200 mb-4 flex items-center gap-2">
            <FolderPlus className="w-5 h-5 text-indigo-400" />
            New Workspace
          </h2>
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-950/40 border border-red-900/30 text-red-300 text-xs">
              {error}
            </div>
          )}
          <form onSubmit={handleCreate} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Project Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Acme SaaS Platform"
                required
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2">Description (Optional)</label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what this project is about..."
                rows={3}
                className="w-full px-4 py-2.5 rounded-xl glass-input text-sm resize-none"
              />
            </div>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsCreating(false);
                  setError(null);
                }}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-slate-200 text-sm transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigoBrand hover:bg-indigoBrand/90 font-semibold text-sm transition-colors disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Create'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.length > 0 ? (
            projects.map((project) => (
              <button
                key={project._id}
                onClick={() => onSelectProject(project._id)}
                className="glass glass-hover p-6 rounded-2xl text-left transition-all duration-200 group flex items-start justify-between"
              >
                <div className="flex-1 pr-4">
                  <h3 className="font-bold text-slate-200 group-hover:text-indigo-400 transition-colors flex items-center gap-2">
                    <FolderKanban className="w-4 h-4 text-indigo-400" />
                    {project.name}
                  </h3>
                  <p className="text-slate-400 text-sm mt-2 line-clamp-2 min-h-10">
                    {project.description || 'No description provided.'}
                  </p>
                  <div className="flex items-center gap-4 mt-4 text-xs text-slate-500">
                    <span>Role: <span className="text-indigo-400 font-semibold">{project.owner === (project as any).user ? 'Owner' : 'Member'}</span></span>
                    <span>Members: {project.members.length + 1}</span>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-slate-500 group-hover:text-indigo-400 transition-all group-hover:translate-x-1 self-center" />
              </button>
            ))
          ) : (
            <div className="col-span-2 glass p-12 rounded-2xl text-center flex flex-col items-center justify-center">
              <div className="p-4 bg-slate-500/10 border border-slate-500/20 text-slate-400 rounded-2xl mb-4">
                <FileText className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-semibold text-slate-300">No Projects Found</h3>
              <p className="text-slate-400 text-sm max-w-sm mt-2">
                You are not associated with any projects. Click the button above to launch your first collaborative workspace.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
export default ProjectSelector;
