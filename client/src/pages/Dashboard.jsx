import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Plus, Terminal, LogOut, Code, FolderOpen, Calendar, Trash2, Loader2, Play } from 'lucide-react';

export default function Dashboard() {
  const { user, logout } = useAuth();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  const navigate = useNavigate();

  const fetchProjects = async () => {
    try {
      const res = await axios.get('/api/projects');
      setProjects(res.data);
    } catch (err) {
      console.error('Error fetching projects', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    setCreateLoading(true);
    try {
      const res = await axios.post('/api/projects', { title: newTitle });
      setModalOpen(false);
      setNewTitle('');
      // Navigate straight to the workspace
      navigate(`/project/${res.data._id}`);
    } catch (err) {
      console.error('Error creating project', err);
    } finally {
      setCreateLoading(false);
    }
  };

  const handleDelete = async (projectId, e) => {
    e.stopPropagation(); // Avoid triggering open project click
    if (!window.confirm('Are you sure you want to delete this project?')) return;

    try {
      await axios.delete(`/api/projects/${projectId}`);
      setProjects(prev => prev.filter(p => p._id !== projectId));
    } catch (err) {
      console.error('Error deleting project', err);
    }
  };

  return (
    <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col">
      {/* Top Navbar */}
      <header className="border-b border-slate-800/80 bg-dark-900/60 backdrop-blur-md px-6 py-4 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-sky-400 to-indigo-500 rounded-lg flex items-center justify-center shadow-lg shadow-sky-500/10">
            <Terminal className="w-5 h-5 text-dark-950 stroke-[2.5]" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-white">DevSandbox</h1>
            <span className="text-xs text-sky-400/80 font-medium">Browser Sandbox Platform</span>
          </div>
        </div>

        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-3 px-3 py-1.5 bg-slate-800/40 rounded-xl border border-slate-700/30">
            <div className="w-7 h-7 rounded-full bg-indigo-500/20 text-indigo-300 font-semibold flex items-center justify-center text-sm border border-indigo-500/30">
              {user?.name?.[0]?.toUpperCase() || 'D'}
            </div>
            <span className="text-sm font-medium text-slate-200">{user?.name}</span>
          </div>

          <button
            onClick={logout}
            className="p-2 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 rounded-xl text-slate-400 hover:text-red-400 transition-all cursor-pointer"
            title="Log Out"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-8 flex flex-col">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-bold text-white">Your Development Workspaces</h2>
            <p className="text-slate-400 text-sm mt-1">Select an existing workspace or spin up a new environment</p>
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="flex items-center space-x-2 px-4 py-2.5 bg-gradient-to-r from-sky-400 to-indigo-500 hover:from-sky-500 hover:to-indigo-600 text-dark-950 font-bold rounded-xl shadow-lg shadow-sky-500/10 transition-all cursor-pointer"
          >
            <Plus className="w-5 h-5 stroke-[2.5]" />
            <span>New Sandbox</span>
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex flex-col items-center justify-center py-20">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
            <p className="text-slate-400 text-sm mt-4">Loading workspaces...</p>
          </div>
        ) : projects.length === 0 ? (
          <div className="flex-1 border-2 border-dashed border-slate-800/80 rounded-2xl flex flex-col items-center justify-center p-12 text-center bg-slate-900/10">
            <div className="w-16 h-16 bg-slate-800/40 rounded-2xl flex items-center justify-center text-slate-400 mb-4 border border-slate-700/30">
              <Code className="w-8 h-8" />
            </div>
            <h3 className="text-lg font-semibold text-slate-200">No sandboxes found</h3>
            <p className="text-slate-400 text-sm max-w-sm mt-2 mb-6">
              Get started by spinning up your first fully functional in-browser sandbox container.
            </p>
            <button
              onClick={() => setModalOpen(true)}
              className="flex items-center space-x-2 px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl transition-all cursor-pointer"
            >
              <Plus className="w-5 h-5" />
              <span>Create Sandbox</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => (
              <div
                key={project._id}
                onClick={() => navigate(`/project/${project._id}`)}
                className="group p-5 bg-dark-900/40 hover:bg-dark-900/80 border border-slate-800/60 hover:border-slate-700/80 rounded-2xl transition-all duration-300 shadow-md cursor-pointer relative flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-10 h-10 bg-sky-500/10 rounded-xl flex items-center justify-center text-sky-400 border border-sky-500/20 group-hover:bg-sky-500/20 transition-all">
                      <FolderOpen className="w-5 h-5" />
                    </div>
                    <button
                      onClick={(e) => handleDelete(project._id, e)}
                      className="p-1.5 opacity-0 group-hover:opacity-100 hover:bg-red-500/10 hover:text-red-400 text-slate-500 rounded-lg transition-all cursor-pointer"
                      title="Delete Sandbox"
                    >
                      <Trash2 className="w-4.5 h-4.5" />
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-slate-200 group-hover:text-white transition-colors">
                    {project.title}
                  </h3>
                  <div className="flex items-center text-xs text-slate-500 mt-2 space-x-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>Opened {new Date(project.lastOpened).toLocaleString(undefined, {
                      dateStyle: 'medium',
                      timeStyle: 'short'
                    })}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-800/60">
                  <span className="text-xs font-semibold px-2.5 py-1 bg-slate-800/60 text-slate-400 rounded-lg uppercase tracking-wider border border-slate-700/20">Vite React</span>
                  <span className="text-xs font-semibold text-sky-400 flex items-center space-x-1 group-hover:translate-x-1 transition-transform">
                    <span>Open IDE</span>
                    <Play className="w-3 h-3 fill-sky-400" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Creation Modal */}
      {modalOpen && (
        <div className="fixed inset-0 bg-dark-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="w-full max-w-md p-6 glass rounded-2xl shadow-2xl relative border border-slate-800">
            <h3 className="text-xl font-bold text-white mb-2">Create New Sandbox</h3>
            <p className="text-slate-400 text-sm mb-6">Give your browser-based dev workspace a name to initialize files.</p>

            <form onSubmit={handleCreate} className="space-y-4">
              <div>
                <label className="block text-slate-300 text-xs font-semibold uppercase tracking-wider mb-2">
                  Sandbox Title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-4 py-3 bg-dark-900 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500 transition-colors"
                  placeholder="e.g. dynamic-react-app"
                  autoFocus
                  required
                />
              </div>

              <div className="flex items-center justify-end space-x-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setModalOpen(false);
                    setNewTitle('');
                  }}
                  className="px-4 py-2 text-slate-400 hover:text-slate-200 text-sm font-medium cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createLoading || !newTitle.trim()}
                  className="flex items-center justify-center px-5 py-2 bg-gradient-to-r from-sky-400 to-indigo-500 text-dark-950 font-bold rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm cursor-pointer"
                >
                  {createLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Creating...
                    </>
                  ) : (
                    'Create Workspace'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
