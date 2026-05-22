module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`Socket connected: ${socket.id}`);

    // Join project room
    socket.on('join-project', ({ projectId, user }) => {
      socket.join(projectId);
      socket.projectId = projectId;
      socket.user = user;
      
      console.log(`User ${user?.name || socket.id} joined project: ${projectId}`);
      
      // Notify others in room
      socket.to(projectId).emit('user-joined', {
        socketId: socket.id,
        user
      });
    });

    // Code changes
    socket.on('code-update', ({ projectId, filePath, content }) => {
      // Broadcast to other users in the project room
      socket.to(projectId).emit('code-update', {
        filePath,
        content,
        senderId: socket.id
      });
    });

    // File structure modifications (create, delete, rename)
    socket.on('file-tree-update', ({ projectId, files, folders }) => {
      socket.to(projectId).emit('file-tree-update', {
        files,
        folders,
        senderId: socket.id
      });
    });

    // Client cursor movement (bonus collaboration feature)
    socket.on('cursor-move', ({ projectId, filePath, cursor, user }) => {
      socket.to(projectId).emit('cursor-move', {
        socketId: socket.id,
        filePath,
        cursor,
        user
      });
    });

    // Leave project room explicitly
    socket.on('leave-project', ({ projectId }) => {
      socket.leave(projectId);
      console.log(`Socket ${socket.id} left project: ${projectId}`);
      socket.to(projectId).emit('user-left', {
        socketId: socket.id,
        user: socket.user
      });
    });

    socket.on('disconnect', () => {
      console.log(`Socket disconnected: ${socket.id}`);
      if (socket.projectId) {
        socket.to(socket.projectId).emit('user-left', {
          socketId: socket.id,
          user: socket.user
        });
      }
    });
  });
};
