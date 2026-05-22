import React, { useRef, useEffect } from 'react';
import Editor from '@monaco-editor/react';
import { useProject } from '../context/ProjectContext';
import { X, Play, Code2, Users } from 'lucide-react';

export default function CodeEditor() {
  const {
    files,
    activeFile,
    openTabs,
    selectFile,
    closeTab,
    updateFileContent,
    emitCursorMove,
    collaborators
  } = useProject();

  const editorRef = useRef(null);

  // Helper to determine Monaco editor syntax language
  const getLanguage = (path) => {
    if (!path) return 'plaintext';
    const ext = path.split('.').pop().toLowerCase();
    switch (ext) {
      case 'js':
      case 'jsx':
        return 'javascript';
      case 'ts':
      case 'tsx':
        return 'typescript';
      case 'html':
        return 'html';
      case 'css':
        return 'css';
      case 'json':
        return 'json';
      case 'md':
        return 'markdown';
      default:
        return 'plaintext';
    }
  };

  const handleEditorDidMount = (editor, monaco) => {
    editorRef.current = editor;

    // Track cursor changes to broadcast to collaborators
    editor.onDidChangeCursorPosition((e) => {
      const position = e.position;
      emitCursorMove(activeFile, {
        line: position.lineNumber,
        ch: position.column
      });
    });
  };

  // Focus active file on change
  useEffect(() => {
    if (editorRef.current) {
      editorRef.current.focus();
    }
  }, [activeFile]);

  // Filter collaborators editing the current file
  const activeCollaborators = Object.values(collaborators).filter(
    c => c.filePath === activeFile && c.cursor
  );

  return (
    <div className="flex flex-col h-full bg-dark-900">
      {/* Editor Tabs Navbar */}
      <div className="flex items-center justify-between border-b border-slate-800 bg-dark-950/80 px-2 overflow-x-auto min-h-[41px]">
        <div className="flex items-center space-x-1 overflow-x-auto scrollbar-thin">
          {openTabs.map(tabPath => {
            const fileName = tabPath.split('/').pop();
            const isActive = activeFile === tabPath;

            return (
              <div
                key={tabPath}
                onClick={() => selectFile(tabPath)}
                className={`flex items-center space-x-2 px-3 py-2 text-sm border-r border-slate-800/80 cursor-pointer transition-all select-none ${
                  isActive
                    ? 'bg-dark-900 text-sky-400 font-semibold border-b-2 border-b-sky-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/40'
                }`}
              >
                <span>{fileName}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(tabPath);
                  }}
                  className="p-0.5 hover:bg-slate-800 rounded-md text-slate-500 hover:text-slate-200 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Collaborators online list */}
        {activeCollaborators.length > 0 && (
          <div className="flex items-center space-x-2 px-4 text-xs text-slate-500 border-l border-slate-800">
            <Users className="w-3.5 h-3.5 text-indigo-400" />
            <span className="font-medium text-slate-400">{activeCollaborators.length} active</span>
          </div>
        )}
      </div>

      {/* Editor Content Box */}
      <div className="flex-1 relative">
        {activeFile ? (
          <div className="h-full">
            <Editor
              height="100%"
              theme="vs-dark"
              language={getLanguage(activeFile)}
              value={files[activeFile]?.code || ''}
              onChange={(val) => updateFileContent(activeFile, val || '')}
              onMount={handleEditorDidMount}
              options={{
                fontSize: 14,
                fontFamily: "'Fira Code', 'Courier New', Consolas, monospace",
                minimap: { enabled: false },
                automaticLayout: true,
                padding: { top: 12 },
                cursorBlinking: "smooth",
                cursorSmoothCaretAnimation: "on",
                renderWhitespace: "selection",
                lineNumbersMinChars: 3
              }}
            />

            {/* Collaborators floating status bar overlay */}
            {activeCollaborators.length > 0 && (
              <div className="absolute bottom-2 right-2 z-10 flex flex-col space-y-1">
                {activeCollaborators.map((c, idx) => (
                  <div
                    key={idx}
                    className="flex items-center space-x-1.5 px-2 py-1 bg-indigo-950/80 border border-indigo-800/40 rounded-md text-[10px] text-indigo-200 shadow-md"
                  >
                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />
                    <span>{c.user?.name} at Line {c.cursor?.line}:{c.cursor?.ch}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-slate-500 bg-dark-900/60">
            <Code2 className="w-12 h-12 text-slate-700 mb-3" />
            <p className="text-sm">Select a file from the explorer sidebar to begin editing</p>
          </div>
        )}
      </div>
    </div>
  );
}
