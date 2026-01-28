const { Server } = require('socket.io');
const { authenticate } = require('../middleware/auth');
const { getUnreadNotificationCount } = require('./notifications');

let io;

const initializeWebSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || "http://localhost:5173",
      methods: ["GET", "POST"]
    }
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;
      if (!token) {
        return next(new Error('Authentication error'));
      }

      const { verifyToken } = require('./jwt');
      const decoded = verifyToken(token);
      
      const { PrismaClient } = require('@prisma/client');
      const prisma = new PrismaClient();
      
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId },
        select: { id: true, email: true, role: true },
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user;
      next();
    } catch (error) {
      next(new Error('Authentication error'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`User ${socket.user.email} connected`);
    
    socket.join(`user_${socket.user.id}`);

    socket.on('join_notifications', async () => {
      try {
        const unreadCount = await getUnreadNotificationCount(socket.user.id);
        socket.emit('unread_count', unreadCount);
      } catch (error) {
        console.error('Error getting unread count:', error);
      }
    });

    socket.on('mark_notifications_read', async () => {
      try {
        const { markNotificationAsRead } = require('./notifications');
        const { getUserNotifications } = require('./notifications');
        
        const notifications = await getUserNotifications(socket.user.id, 50, 0);
        const unreadNotifications = notifications.filter(n => !n.isRead);
        
        for (const notification of unreadNotifications) {
          await markNotificationAsRead(notification.id, socket.user.id);
        }

        socket.emit('notifications_marked_read', true);
        socket.emit('unread_count', 0);
      } catch (error) {
        console.error('Error marking notifications as read:', error);
        socket.emit('error', 'Failed to mark notifications as read');
      }
    });

    socket.on('disconnect', () => {
      console.log(`User ${socket.user.email} disconnected`);
    });
  });
};

const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
  }
};

const emitNotification = (userId, notification) => {
  emitToUser(userId, 'new_notification', notification);
  
  const { getUnreadNotificationCount } = require('./notifications');
  getUnreadNotificationCount(userId).then(count => {
    emitToUser(userId, 'unread_count', count);
  }).catch(error => {
    console.error('Error getting unread count:', error);
  });
};

const emitTaskUpdate = (userId, task, action) => {
  emitToUser(userId, 'task_update', { task, action });
};

module.exports = {
  initializeWebSocket,
  emitToUser,
  emitNotification,
  emitTaskUpdate,
};
