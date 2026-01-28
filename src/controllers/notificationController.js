const { getUserNotifications, markNotificationAsRead, getUnreadNotificationCount } = require('../utils/notifications');

const getNotificationsController = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    
    const notifications = await getUserNotifications(req.user.id, limit, offset);
    const unreadCount = await getUnreadNotificationCount(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: {
        notifications,
        unreadCount,
        pagination: {
          page,
          limit,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

const markNotificationAsReadController = async (req, res, next) => {
  try {
    const { id } = req.params;
    await markNotificationAsRead(id, req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const markAllNotificationsAsReadController = async (req, res, next) => {
  try {
    const { getUserNotifications } = require('../utils/notifications');
    
    const notifications = await getUserNotifications(req.user.id, 100, 0);
    const unreadNotifications = notifications.filter(n => !n.isRead);
    
    for (const notification of unreadNotifications) {
      await markNotificationAsRead(notification.id, req.user.id);
    }
    
    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
      data: null,
    });
  } catch (error) {
    next(error);
  }
};

const getUnreadCountController = async (req, res, next) => {
  try {
    const unreadCount = await getUnreadNotificationCount(req.user.id);
    
    res.status(200).json({
      success: true,
      message: 'Unread count retrieved successfully',
      data: { unreadCount },
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getNotificationsController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  getUnreadCountController,
};
