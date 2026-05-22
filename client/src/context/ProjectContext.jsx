import React, { createContext, useState, useEffect, useContext, useRef } from 'react';
import axios from 'axios';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const ProjectContext = createContext();

export const ProjectProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [project, setProject] = useState(null);
  const [files, setFiles] = useState({}); // format: { "/src/App.jsx": { code: "..." } }
  const [folders, setFolders] = useState([]); // format: ["/src"]
  const [dependencies, setDependencies] = useState({}); // format: { "react": "^18.2.0" }
  const [activeFile, setActiveFile] = useState(null);
  const [openTabs, setOpenTabs] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [socket, setSocket] = useState(null);
  const [collaborators, setCollaborators] = useState({}); // format: { socketId: { user, cursor } }

  const socketRef = useRef(null);

  // Initialize and clean up socket connections
  useEffect(() => {
    if (project && user) {
      const socketUrl = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';
      const s = io(socketUrl);
      socketRef.current = s;
      setSocket(s);

      s.emit('join-project', { projectId: project._id, user });

      s.on('user-joined', ({ socketId, user: joinedUser }) => {
        setCollaborators(prev => ({
          ...prev,
          [socketId]: { user: joinedUser, cursor: null }
        }));
      });

      s.on('user-left', ({ socketId }) => {
        setCollaborators(prev => {
          const next = { ...prev };
          delete next[socketId];
          return next;
        });
      });

      // Synchronize file contents on edits
      s.on('code-update', ({ filePath, content, senderId }) => {
        setFiles(prev => {
          if (prev[filePath] && prev[filePath].code === content) return prev;
          return {
            ...prev,
            [filePath]: { code: content }
          };
        });
      });

      // Synchronize file explorer structure
      s.on('file-tree-update', ({ files: newFiles, folders: newFolders }) => {
        setFiles(newFiles);
        setFolders(newFolders);
      });

      // Collaborative cursor coordinates
      s.on('cursor-move', ({ socketId, filePath, cursor, user: cursorUser }) => {
        setCollaborators(prev => {
          if (!prev[socketId]) {
            return {
              ...prev,
              [socketId]: { user: cursorUser, cursor, filePath }
            };
          }
          return {
            ...prev,
            [socketId]: {
              ...prev[socketId],
              cursor,
              filePath
            }
          };
        });
      });

      return () => {
        s.emit('leave-project', { projectId: project._id });
        s.disconnect();
        socketRef.current = null;
        setSocket(null);
        setCollaborators({});
      };
    }
  }, [project?._id, user]);

  // Load project details
  const loadProject = async (projectId) => {
    try {
      const res = await axios.get(`/api/projects/${projectId}`);
      const proj = res.data;
      setProject(proj);
      
      // Convert database array list to Sandpack file map
      const fileMap = {};
      proj.files.forEach(f => {
        fileMap[f.path] = { code: f.content };
      });
      
      setFiles(fileMap);
      setFolders(proj.folders || []);
      
      // Map schema dependencies
      const deps = {};
      if (proj.dependencies) {
        // Mongoose maps load as objects or maps
        proj.dependencies.forEach ? proj.dependencies.forEach((val, key) => {
          deps[key] = val;
        }) : Object.assign(deps, proj.dependencies);
      }
      setDependencies(deps);

      // Default active tab selection
      const tabToOpen = fileMap['/src/App.jsx'] ? '/src/App.jsx' : Object.keys(fileMap)[0] || null;
      if (tabToOpen) {
        setActiveFile(tabToOpen);
        setOpenTabs([tabToOpen]);
      }
    } catch (err) {
      console.error('Failed to load project:', err);
    }
  };

  // Switch tabs and select files
  const selectFile = (path) => {
    if (!openTabs.includes(path)) {
      setOpenTabs(prev => [...prev, path]);
    }
    setActiveFile(path);
  };

  // Close tab
  const closeTab = (path) => {
    const newTabs = openTabs.filter(t => t !== path);
    setOpenTabs(newTabs);
    if (activeFile === path) {
      setActiveFile(newTabs[newTabs.length - 1] || null);
    }
  };

  // Save to MongoDB
  const saveProject = async (currentFiles = files, currentFolders = folders, currentDeps = dependencies) => {
    if (!project) return;
    setIsSaving(true);
    try {
      // Map file map back to DB array
      const filesArr = Object.entries(currentFiles).map(([path, fileObj]) => ({
        name: path.split('/').pop(),
        path: path,
        content: fileObj.code
      }));

      await axios.put(`/api/projects/${project._id}`, {
        files: filesArr,
        folders: currentFolders,
        dependencies: currentDeps
      });
    } catch (err) {
      console.error('Save project error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  // Update file content dynamically
  const updateFileContent = (path, content) => {
    setFiles(prev => {
      const next = {
        ...prev,
        [path]: { code: content }
      };
      
      // Emit code change to collaborators
      if (socketRef.current) {
        socketRef.current.emit('code-update', {
          projectId: project._id,
          filePath: path,
          content
        });
      }

      // Auto save to DB with a slight delay
      return next;
    });
  };

  // Create new file
  const createFile = (path) => {
    if (files[path]) return; // Avoid overwriting
    
    const name = path.split('/').pop();
    const newFiles = {
      ...files,
      [path]: { code: `// New file ${name}\n` }
    };
    
    setFiles(newFiles);
    selectFile(path);

    if (socketRef.current) {
      socketRef.current.emit('file-tree-update', {
        projectId: project._id,
        files: newFiles,
        folders
      });
    }

    saveProject(newFiles, folders, dependencies);
  };

  // Create new folder
  const createFolder = (path) => {
    if (folders.includes(path)) return;
    
    const newFolders = [...folders, path];
    setFolders(newFolders);

    if (socketRef.current) {
      socketRef.current.emit('file-tree-update', {
        projectId: project._id,
        files,
        folders: newFolders
      });
    }

    saveProject(files, newFolders, dependencies);
  };

  // Delete file
  const deleteFile = (path) => {
    const newFiles = { ...files };
    delete newFiles[path];
    setFiles(newFiles);
    
    // Close tab if open
    closeTab(path);

    if (socketRef.current) {
      socketRef.current.emit('file-tree-update', {
        projectId: project._id,
        files: newFiles,
        folders
      });
    }

    saveProject(newFiles, folders, dependencies);
  };

  // Delete folder recursive
  const deleteFolder = (folderPath) => {
    const newFolders = folders.filter(f => f !== folderPath && !f.startsWith(folderPath + '/'));
    const newFiles = { ...files };
    
    // Remove files under folder
    Object.keys(files).forEach(filePath => {
      if (filePath.startsWith(folderPath + '/')) {
        delete newFiles[filePath];
        // Close tab if open
        closeTab(filePath);
      }
    });

    setFiles(newFiles);
    setFolders(newFolders);

    if (socketRef.current) {
      socketRef.current.emit('file-tree-update', {
        projectId: project._id,
        files: newFiles,
        folders: newFolders
      });
    }

    saveProject(newFiles, newFolders, dependencies);
  };

  // Rename file
  const renameFile = (oldPath, newPath) => {
    if (files[newPath] || !files[oldPath]) return;

    const fileContent = files[oldPath].code;
    const newFiles = { ...files };
    delete newFiles[oldPath];
    newFiles[newPath] = { code: fileContent };

    setFiles(newFiles);

    // Swap tab
    if (openTabs.includes(oldPath)) {
      setOpenTabs(prev => prev.map(t => t === oldPath ? newPath : t));
    }
    if (activeFile === oldPath) {
      setActiveFile(newPath);
    }

    if (socketRef.current) {
      socketRef.current.emit('file-tree-update', {
        projectId: project._id,
        files: newFiles,
        folders
      });
    }

    saveProject(newFiles, folders, dependencies);
  };

  // Rename folder recursive
  const renameFolder = (oldPath, newPath) => {
    // 1. Rename folder listings
    const newFolders = folders.map(f => {
      if (f === oldPath) return newPath;
      if (f.startsWith(oldPath + '/')) {
        return f.replace(oldPath, newPath);
      }
      return f;
    });

    // 2. Rename files
    const newFiles = {};
    Object.entries(files).forEach(([path, fileObj]) => {
      if (path.startsWith(oldPath + '/')) {
        const updatedPath = path.replace(oldPath, newPath);
        newFiles[updatedPath] = fileObj;
        
        // Swap tab if open
        if (openTabs.includes(path)) {
          setOpenTabs(prev => prev.map(t => t === path ? updatedPath : t));
        }
        if (activeFile === path) {
          setActiveFile(updatedPath);
        }
      } else {
        newFiles[path] = fileObj;
      }
    });

    setFiles(newFiles);
    setFolders(newFolders);

    if (socketRef.current) {
      socketRef.current.emit('file-tree-update', {
        projectId: project._id,
        files: newFiles,
        folders: newFolders
      });
    }

    saveProject(newFiles, newFolders, dependencies);
  };

  // Install package and write it into the package.json dependency block
  const installPackage = (packageName, version = 'latest') => {
    const newDeps = {
      ...dependencies,
      [packageName]: version
    };
    setDependencies(newDeps);

    // Sync package.json virtual file content so Sandpack picks up the dependency automatically
    const packageJsonPath = '/package.json';
    if (files[packageJsonPath]) {
      try {
        const pkgObj = JSON.parse(files[packageJsonPath].code);
        pkgObj.dependencies = {
          ...pkgObj.dependencies,
          [packageName]: version
        };
        const updatedContent = JSON.stringify(pkgObj, null, 2);
        
        const newFiles = {
          ...files,
          [packageJsonPath]: { code: updatedContent }
        };
        setFiles(newFiles);

        if (socketRef.current) {
          socketRef.current.emit('file-tree-update', {
            projectId: project._id,
            files: newFiles,
            folders
          });
        }
        saveProject(newFiles, folders, newDeps);
      } catch (e) {
        console.error('Error parsing virtual package.json', e);
        saveProject(files, folders, newDeps);
      }
    } else {
      saveProject(files, folders, newDeps);
    }
  };

  // Emit cursor movement (collaborative editing)
  const emitCursorMove = (filePath, cursor) => {
    if (socketRef.current && user) {
      socketRef.current.emit('cursor-move', {
        projectId: project._id,
        filePath,
        cursor,
        user
      });
    }
  };

  return (
    <ProjectContext.Provider
      value={{
        project,
        files,
        folders,
        dependencies,
        activeFile,
        openTabs,
        isSaving,
        collaborators,
        loadProject,
        selectFile,
        closeTab,
        updateFileContent,
        createFile,
        createFolder,
        deleteFile,
        deleteFolder,
        renameFile,
        renameFolder,
        installPackage,
        saveProject,
        emitCursorMove
      }}
    >
      {children}
    </ProjectContext.Provider>
  );
};

export const useProject = () => useContext(ProjectContext);
export default ProjectContext;
