import React, { useState } from 'react';
import { useProject } from '../context/ProjectContext';
import { Folder, File, ChevronRight, ChevronDown, Plus, FolderPlus, Edit, Trash2, Check, X } from 'lucide-react';

export default function FileExplorer() {
  const {
    files,
    folders,
    activeFile,
    selectFile,
    createFile,
    createFolder,
    deleteFile,
    deleteFolder,
    renameFile,
    renameFolder
  } = useProject();

  const [expanded, setExpanded] = useState({ '/': true });
  const [createType, setCreateType] = useState(null); // 'file' or 'folder'
  const [createParent, setCreateParent] = useState(null); // path of parent
  const [newNameInput, setNewNameInput] = useState('');
  
  const [renamingPath, setRenamingPath] = useState(null); // path of file/folder being renamed
  const [renameInput, setRenameInput] = useState('');

  const toggleExpand = (path) => {
    setExpanded(prev => ({ ...prev, [path]: !prev[path] }));
  };

  const handleStartCreate = (parentPath, type, e) => {
    e.stopPropagation();
    setExpanded(prev => ({ ...prev, [parentPath]: true }));
    setCreateParent(parentPath);
    setCreateType(type);
    setNewNameInput('');
  };

  const handleConfirmCreate = () => {
    if (!newNameInput.trim()) {
      handleCancelCreate();
      return;
    }

    const prefix = createParent === '/' ? '' : createParent;
    const fullPath = `${prefix}/${newNameInput.trim()}`;

    if (createType === 'file') {
      createFile(fullPath);
    } else {
      createFolder(fullPath);
    }

    handleCancelCreate();
  };

  const handleCancelCreate = () => {
    setCreateParent(null);
    setCreateType(null);
    setNewNameInput('');
  };

  const handleStartRename = (path, currentName, e) => {
    e.stopPropagation();
    setRenamingPath(path);
    setRenameInput(currentName);
  };

  const handleConfirmRename = (isFolder) => {
    if (!renameInput.trim()) {
      setRenamingPath(null);
      return;
    }

    const parts = renamingPath.split('/');
    parts.pop();
    const prefix = parts.join('/');
    const newPath = `${prefix}/${renameInput.trim()}`;

    if (isFolder) {
      renameFolder(renamingPath, newPath);
    } else {
      renameFile(renamingPath, newPath);
    }
    setRenamingPath(null);
  };

  const handleDeleteItem = (path, isFolder, e) => {
    e.stopPropagation();
    if (!window.confirm(`Delete ${isFolder ? 'folder' : 'file'} "${path.split('/').pop()}"?`)) return;

    if (isFolder) {
      deleteFolder(path);
    } else {
      deleteFile(path);
    }
  };

  // Render a directory level recursively
  const renderDir = (dirPath) => {
    const isExpanded = expanded[dirPath];

    // Subfolders directly inside dirPath
    const subfolders = folders.filter(f => {
      const idx = f.lastIndexOf('/');
      const parent = idx === 0 ? '/' : f.substring(0, idx);
      return parent === dirPath && f !== dirPath;
    }).sort();

    // Files directly inside dirPath
    const dirFiles = Object.keys(files).filter(f => {
      const idx = f.lastIndexOf('/');
      const parent = idx === 0 ? '/' : f.substring(0, idx);
      return parent === dirPath;
    }).sort();

    return (
      <div className="flex flex-col select-none">
        {/* Render child folders */}
        {subfolders.map(folderPath => {
          const folderName = folderPath.split('/').pop();
          const isFolderExpanded = expanded[folderPath];
          const isItemRenaming = renamingPath === folderPath;

          return (
            <div key={folderPath} className="flex flex-col ml-3">
              <div
                onClick={() => toggleExpand(folderPath)}
                className="group flex items-center justify-between px-2 py-1.5 hover:bg-slate-800/50 rounded-lg cursor-pointer transition-colors text-slate-300 hover:text-white"
              >
                <div className="flex items-center space-x-2 truncate">
                  {isFolderExpanded ? <ChevronDown className="w-3.5 h-3.5 text-slate-500" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-500" />}
                  <Folder className="w-4 h-4 text-sky-400 fill-sky-400/10 shrink-0" />
                  
                  {isItemRenaming ? (
                    <input
                      type="text"
                      value={renameInput}
                      onChange={(e) => setRenameInput(e.target.value)}
                      onClick={(e) => e.stopPropagation()}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleConfirmRename(true);
                        if (e.key === 'Escape') setRenamingPath(null);
                      }}
                      className="bg-dark-950 border border-sky-500 px-1 text-sm rounded focus:outline-none w-24 text-white"
                      autoFocus
                    />
                  ) : (
                    <span className="text-sm font-medium">{folderName}</span>
                  )}
                </div>

                {!isItemRenaming && (
                  <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={(e) => handleStartCreate(folderPath, 'file', e)}
                      className="p-1 hover:bg-slate-700/60 rounded text-slate-400 hover:text-white"
                      title="New File"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleStartCreate(folderPath, 'folder', e)}
                      className="p-1 hover:bg-slate-700/60 rounded text-slate-400 hover:text-white"
                      title="New Folder"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleStartRename(folderPath, folderName, e)}
                      className="p-1 hover:bg-slate-700/60 rounded text-slate-400 hover:text-white"
                      title="Rename"
                    >
                      <Edit className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={(e) => handleDeleteItem(folderPath, true, e)}
                      className="p-1 hover:bg-red-500/20 rounded text-slate-400 hover:text-red-400"
                      title="Delete"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Render contents recursively if expanded */}
              {isFolderExpanded && renderDir(folderPath)}
            </div>
          );
        })}

        {/* Input box for new item within this folder */}
        {createParent === dirPath && (
          <div className="flex items-center space-x-2 ml-7 px-2 py-1.5 bg-slate-800/30 rounded-lg">
            {createType === 'file' ? (
              <File className="w-4 h-4 text-slate-400 shrink-0" />
            ) : (
              <Folder className="w-4 h-4 text-sky-400 shrink-0" />
            )}
            <input
              type="text"
              value={newNameInput}
              onChange={(e) => setNewNameInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleConfirmCreate();
                if (e.key === 'Escape') handleCancelCreate();
              }}
              placeholder={`Name...`}
              className="bg-dark-950 border border-sky-500 px-1 text-xs rounded focus:outline-none w-24 text-white"
              autoFocus
            />
            <button onClick={handleConfirmCreate} className="text-emerald-400 hover:text-emerald-300">
              <Check className="w-3.5 h-3.5" />
            </button>
            <button onClick={handleCancelCreate} className="text-red-400 hover:text-red-300">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Render files in this directory */}
        {dirFiles.map(filePath => {
          const fileName = filePath.split('/').pop();
          const isFileActive = activeFile === filePath;
          const isItemRenaming = renamingPath === filePath;

          return (
            <div
              key={filePath}
              onClick={() => selectFile(filePath)}
              className={`group flex items-center justify-between ml-7 px-2 py-1.5 hover:bg-slate-800/40 rounded-lg cursor-pointer transition-colors ${
                isFileActive ? 'bg-slate-800/60 text-sky-400 font-medium' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center space-x-2 truncate">
                <File className={`w-4 h-4 shrink-0 ${isFileActive ? 'text-sky-400' : 'text-slate-500'}`} />
                {isItemRenaming ? (
                  <input
                    type="text"
                    value={renameInput}
                    onChange={(e) => setRenameInput(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleConfirmRename(false);
                      if (e.key === 'Escape') setRenamingPath(null);
                    }}
                    className="bg-dark-950 border border-sky-500 px-1 text-xs rounded focus:outline-none w-24 text-white"
                    autoFocus
                  />
                ) : (
                  <span className="text-sm truncate">{fileName}</span>
                )}
              </div>

              {!isItemRenaming && (
                <div className="flex items-center space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => handleStartRename(filePath, fileName, e)}
                    className="p-1 hover:bg-slate-700/60 rounded text-slate-400 hover:text-white"
                    title="Rename"
                  >
                    <Edit className="w-3 h-3" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteItem(filePath, false, e)}
                    className="p-1 hover:bg-red-500/20 rounded text-slate-400 hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="flex flex-col h-full bg-dark-950 border-r border-slate-800/60">
      {/* Sidebar Section Header */}
      <div className="px-4 py-3 flex items-center justify-between border-b border-slate-800/80 bg-dark-900/40">
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Explorer</span>
        <div className="flex items-center space-x-1">
          <button
            onClick={(e) => handleStartCreate('/', 'file', e)}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
            title="New File"
          >
            <Plus className="w-4 h-4" />
          </button>
          <button
            onClick={(e) => handleStartCreate('/', 'folder', e)}
            className="p-1.5 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all cursor-pointer"
            title="New Folder"
          >
            <FolderPlus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Explorer Tree Body */}
      <div className="flex-1 overflow-y-auto px-2 py-3 space-y-1">
        {/* Root Directory Level */}
        {renderDir('/')}
      </div>
    </div>
  );
}
