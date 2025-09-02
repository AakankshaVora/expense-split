const express = require('express');
const router = express.Router();
const notificationController = require('../components/notification');

// Get all notifications for a user
router.get('/user/:userId', notificationController.getUserNotifications);

// Mark notification as read
router.put('/read/:notificationId', notificationController.markAsRead);

// Mark all notifications as read for a user
router.put('/read-all/:userId', notificationController.markAllAsRead);

// Delete a notification
router.delete('/:notificationId', notificationController.deleteNotification);

// Delete all notifications for a user
router.delete('/user/:userId', notificationController.deleteAllNotifications);

// Get unread count for a user
router.get('/unread-count/:userId', notificationController.getUnreadCount);

module.exports = router;
