const model = require("../model/schema");
const logger = require("../helper/logger");

// Get all notifications for a user
exports.getUserNotifications = async (req, res) => {
  try {
    let { userId } = req.params;
    const { page = 1, limit = 20 } = req.query;


    const skip = (page - 1) * limit;

    // Resolve when client sends email instead of ObjectId
    if (userId && userId.includes('@')) {
      const user = await model.User.findOne({ emailId: userId });
      if (user) {
        userId = user._id.toString();
      }
    }

    let query = { userId };


    const notifications = await model.Notification.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));

    const total = await model.Notification.countDocuments(query);


    res.status(200).json({
      status: "Success",
      notifications,
      pagination: {
        currentPage: parseInt(page),
        totalPages: Math.ceil(total / limit),
        totalNotifications: total,
        hasNextPage: skip + notifications.length < total,
        hasPrevPage: page > 1,
      },
    });
  } catch (err) {
    console.error("❌ Error getting user notifications:", err);
    logger.error(`Error getting user notifications: ${err.message}`);
    res.status(500).json({
      status: "Error",
      message: "Failed to fetch notifications",
    });
  }
};

// Mark notification as read
exports.markAsRead = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await model.Notification.findByIdAndUpdate(
      notificationId,
      { isUnRead: false },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        status: "Error",
        message: "Notification not found",
      });
    }

    res.status(200).json({
      status: "Success",
      message: "Notification marked as read",
      notification,
    });
  } catch (err) {
    logger.error(`Error marking notification as read: ${err.message}`);
    res.status(500).json({
      status: "Error",
      message: "Failed to mark notification as read",
    });
  }
};

// Mark all notifications as read for a user
exports.markAllAsRead = async (req, res) => {
  try {
    let { userId } = req.params;

    if (userId && userId.includes('@')) {
      const user = await model.User.findOne({ emailId: userId });
      if (user) {
        userId = user._id.toString();
      }
    }

    const result = await model.Notification.updateMany(
      { userId, isUnRead: true },
      { isUnRead: false }
    );

    res.status(200).json({
      status: "Success",
      message: "All notifications marked as read",
      updatedCount: result.modifiedCount,
    });
  } catch (err) {
    logger.error(`Error marking all notifications as read: ${err.message}`);
    res.status(500).json({
      status: "Error",
      message: "Failed to mark notifications as read",
    });
  }
};

// Delete a notification
exports.deleteNotification = async (req, res) => {
  try {
    const { notificationId } = req.params;

    const notification = await model.Notification.findByIdAndDelete(
      notificationId
    );

    if (!notification) {
      return res.status(404).json({
        status: "Error",
        message: "Notification not found",
      });
    }

    res.status(200).json({
      status: "Success",
      message: "Notification deleted successfully",
    });
  } catch (err) {
    logger.error(`Error deleting notification: ${err.message}`);
    res.status(500).json({
      status: "Error",
      message: "Failed to delete notification",
    });
  }
};

// Delete all notifications for a user
exports.deleteAllNotifications = async (req, res) => {
  try {
    let { userId } = req.params;

    if (userId && userId.includes('@')) {
      const user = await model.User.findOne({ emailId: userId });
      if (user) {
        userId = user._id.toString();
      }
    }

    const result = await model.Notification.deleteMany({ userId });

    res.status(200).json({
      status: "Success",
      message: "All notifications deleted successfully",
      deletedCount: result.deletedCount,
    });
  } catch (err) {
    logger.error(`Error deleting all notifications: ${err.message}`);
    res.status(500).json({
      status: "Error",
      message: "Failed to delete notifications",
    });
  }
};

// Get unread count for a user
exports.getUnreadCount = async (req, res) => {
  try {
    let { userId } = req.params;

    if (userId && userId.includes('@')) {
      const user = await model.User.findOne({ emailId: userId });
      if (user) {
        userId = user._id.toString();
      }
    }

    const count = await model.Notification.countDocuments({
      userId,
      isUnRead: true,
    });

    res.status(200).json({
      status: "Success",
      unreadCount: count,
    });
  } catch (err) {
    logger.error(`Error getting unread count: ${err.message}`);
    res.status(500).json({
      status: "Error",
      message: "Failed to get unread count",
    });
  }
};

// Removed test/debug endpoints
