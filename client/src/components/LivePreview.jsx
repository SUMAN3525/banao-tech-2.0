import { useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { SandpackProvider, SandpackPreview } from '@codesandbox/sandpack-react';
import { Play, Package, Loader2, Sparkles, Plus, Maximize2, Minimize2 } from 'lucide-react';

export default function LivePreview() {
  const { files, dependencies, installPackage } = useProject();
  const [packageName, setPackageName] = useState('');
  const [installing, setInstalling] = useState(false);
  const [installMessage, setInstallMessage] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const handleInstallPackage = async (e) => {
    e.preventDefault();
    if (!packageName.trim()) return;

    setInstalling(true);
    setInstallMessage(`Installing ${packageName}...`);

    try {
      // Simulate installation state loader for premium UX
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      installPackage(packageName.trim(), 'latest');
      
      setInstallMessage(`Success: ${packageName} is ready to use!`);
      setPackageName('');
      setTimeout(() => setInstallMessage(''), 3000);
    } catch (err) {
      console.error(err);
      setInstallMessage('Failed to install package.');
    } finally {
      setInstalling(false);
    }
  };

  // Convert files object into a clean Sandpack file map
  // To avoid any template matching issues, we map keys correctly.
  const sandpackFiles = {};
  Object.entries(files).forEach(([path, fileObj]) => {
    // Sandpack prefers relative paths for imports, keeping leading slash is supported
    sandpackFiles[path] = { code: fileObj.code };
  });

  return (
    <div className={`flex flex-col bg-dark-900 ${
      isFullscreen 
        ? "fixed inset-0 z-50 p-4" 
        : "h-full border-l border-slate-800/80"
    }`}>
      {/* Top Tabs */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-dark-950/80 px-4 min-h-[41px]">
        <div className="flex items-center space-x-2 py-2 text-sm font-semibold text-sky-400">
          <Play className="w-3.5 h-3.5" />
          <span>Live Output</span>
        </div>

        <div className="flex items-center space-x-3">
          <div className="flex items-center space-x-1">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider pl-1">Live Hot Reloading</span>
          </div>
          
          <div className="h-4 w-px bg-slate-800"></div>

          <button
            onClick={() => setIsFullscreen(!isFullscreen)}
            className="p-1 bg-slate-800/40 hover:bg-slate-800 border border-slate-700/30 hover:border-slate-600/50 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer flex items-center justify-center shrink-0"
            title={isFullscreen ? "Minimize Preview" : "Maximize Preview (Fullscreen)"}
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Package Installer Header Bar */}
      <div className="px-4 py-2.5 bg-dark-900 border-b border-slate-800/50 flex flex-col space-y-2">
        <form onSubmit={handleInstallPackage} className="flex items-center space-x-2">
          <div className="relative flex-1">
            <Package className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
            <input
              type="text"
              value={packageName}
              onChange={(e) => setPackageName(e.target.value)}
              placeholder="Install npm package (e.g. lodash)"
              disabled={installing}
              className="w-full pl-9 pr-3 py-1.5 bg-dark-950/80 border border-slate-800 focus:border-sky-500/60 rounded-lg text-xs text-slate-100 placeholder-slate-500 focus:outline-none transition-colors"
            />
          </div>
          <button
            type="submit"
            disabled={installing || !packageName.trim()}
            className="flex items-center space-x-1 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 font-semibold rounded-lg text-xs border border-slate-700/60 transition-all cursor-pointer shrink-0"
          >
            {installing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
            <span>Install</span>
          </button>
        </form>

        {installMessage && (
          <div className={`text-[10px] font-semibold flex items-center space-x-1.5 ${
            installMessage.startsWith('Success') ? 'text-emerald-400' : 'text-sky-400'
          }`}>
            <Sparkles className="w-3 h-3 animate-pulse" />
            <span>{installMessage}</span>
          </div>
        )}
      </div>

      {/* Sandbox Execution Provider container */}
      <div className="flex-1 bg-dark-950 relative overflow-hidden">
        {/* We load Sandpack with custom setup */}
        <SandpackProvider
          files={sandpackFiles}
          template="static"
          customSetup={{
            dependencies: dependencies
          }}
          options={{
            initMode: "immediate",
            recompileDelay: 300,
            classes: {
              "sp-wrapper": "h-full flex flex-col",
              "sp-layout": "h-full border-0 rounded-none bg-transparent"
            }
          }}
        >
          <div className="h-full w-full">
            <SandpackPreview
              style={{ height: '100%', width: '100%' }}
              showNavigator={false}
              showOpenInCodeSandbox={false}
              showRefreshButton={true}
            />
          </div>
        </SandpackProvider>
      </div>
    </div>
  );
}
