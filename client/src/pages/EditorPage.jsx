import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useProject } from '../context/ProjectContext';
import FileExplorer from '../components/FileExplorer';
import CodeEditor from '../components/CodeEditor';
import LivePreview from '../components/LivePreview';
import { Terminal, Home, Save, Loader2, CheckCircle2, ChevronRight } from 'lucide-react';

export default function EditorPage() {
  const { id } = useParams();
  const { project, loadProject, isSaving, saveProject, files, folders, dependencies } = useProject();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const init = async () => {
      await loadProject(id);
      setLoading(false);
    };
    init();
  }, [id]);

  const handleManualSave = () => {
    saveProject(files, folders, dependencies);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col items-center justify-center">
        <Loader2 className="w-12 h-12 text-sky-400 animate-spin" />
        <p className="text-slate-400 text-sm mt-4">Setting up sandbox container dev environment...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="min-h-screen bg-dark-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-2xl font-bold text-red-400 mb-2">Workspace Error</h2>
        <p className="text-slate-400 mb-6">Could not load this development workspace. It may have been deleted or you lack permissions.</p>
        <Link to="/" className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl border border-slate-700 font-semibold transition-all">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="h-screen bg-dark-950 text-slate-100 flex flex-col overflow-hidden">
      {/* Workspace Header Topbar */}
      <header className="h-14 border-b border-slate-800 bg-dark-900/60 backdrop-blur-md px-4 flex items-center justify-between z-30 shrink-0 select-none">
        <div className="flex items-center space-x-3 min-w-0">
          <Link
            to="/"
            className="p-1.5 bg-slate-800/40 hover:bg-slate-800 border border-slate-700/30 hover:border-slate-600/50 rounded-xl text-slate-400 hover:text-white transition-all cursor-pointer flex items-center justify-center shrink-0"
            title="Dashboard"
          >
            <Home className="w-4 h-4" />
          </Link>
          <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />
          <div className="flex items-center space-x-2.5 min-w-0">
            <Terminal className="w-4 h-4 text-sky-400 shrink-0" />
            <h1 className="text-sm font-bold text-white truncate">{project.title}</h1>
            <span className="text-[10px] font-bold px-2 py-0.5 bg-indigo-500/10 text-indigo-300 rounded border border-indigo-500/20 uppercase tracking-wider shrink-0">sandbox</span>
          </div>
        </div>

        {/* Sync/Save indicators and collaborate status */}
        <div className="flex items-center space-x-4">
          <div className="flex items-center text-xs text-slate-400">
            {isSaving ? (
              <span className="flex items-center text-sky-400 font-medium">
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                Auto-saving...
              </span>
            ) : (
              <span className="flex items-center text-emerald-400/90 font-medium">
                <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />
                All changes saved
              </span>
            )}
          </div>

          <button
            onClick={handleManualSave}
            disabled={isSaving}
            className="flex items-center space-x-1.5 px-3.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 hover:text-white font-semibold rounded-xl text-xs border border-slate-700/60 hover:border-slate-600 transition-all cursor-pointer"
            title="Manual Force Save (Ctrl+S)"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save</span>
          </button>
        </div>
      </header>

      {/* Main Sandbox Grid Workspace */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Side: Folder Tree Explorer */}
        <div className="w-64 h-full shrink-0 flex flex-col">
          <FileExplorer />
        </div>

        {/* Middle/Right: Code Editor & Sandpack Running Iframe container */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
          {/* Middle: Code Editor */}
          <div className="flex-1 h-full min-w-0">
            <CodeEditor />
          </div>

          {/* Right: Sandbox Hot preview container */}
          <div className="w-full lg:w-[35%] h-full shrink-0">
            <LivePreview />
          </div>
        </div>
      </div>
    </div>
  );
}
