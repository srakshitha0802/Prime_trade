const express = require('express');
const {
  getNotificationsController,
  markNotificationAsReadController,
  markAllNotificationsAsReadController,
  getUnreadCountController,
} = require('../controllers/notificationController');
const { authenticate } = require('../middleware/auth');
const { userRateLimit } = require('../middleware/rateLimitAdvanced');

const router = express.Router();

router.use(authenticate);
router.use(userRateLimit);

router.get('/', getNotificationsController);
router.get('/unread-count', getUnreadCountController);
router.put('/:id/read', markNotificationAsReadController);
router.put('/read-all', markAllNotificationsAsReadController);

module.exports = router;
