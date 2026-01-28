const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

const createNotification = async (userId, title, message, type = 'INFO') => {
  try {
    return await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type,
      },
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
    throw error;
  }
};

const getUserNotifications = async (userId, limit = 10, offset = 0) => {
  try {
    // Convert to integers if they come as strings
    const limitNum = parseInt(limit, 10) || 10;
    const offsetNum = parseInt(offset, 10) || 0;
    
    return await prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limitNum,
      skip: offsetNum,
    });
  } catch (error) {
    console.error('Failed to get notifications:', error);
    throw error;
  }
};

const markNotificationAsRead = async (notificationId, userId) => {
  try {
    return await prisma.notification.updateMany({
      where: { 
        id: notificationId,
        userId,
      },
      data: { isRead: true },
    });
  } catch (error) {
    console.error('Failed to mark notification as read:', error);
    throw error;
  }
};

const getUnreadNotificationCount = async (userId) => {
  try {
    return await prisma.notification.count({
      where: { 
        userId,
        isRead: false,
      },
    });
  } catch (error) {
    console.error('Failed to get unread notification count:', error);
    throw error;
  }
};

module.exports = {
  createNotification,
  getUserNotifications,
  markNotificationAsRead,
  getUnreadNotificationCount,
};
