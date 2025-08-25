const logger = require("../helper/logger");
const model = require("../model/schema");

class NotificationService {
  constructor(websocketServer) {
    this.ws = websocketServer;
  }

  // Helper method to get user email from ObjectId
  async getUserEmail(userId) {
    try {
      const user = await model.User.findById(userId);
      return user ? user.emailId : null;
    } catch (error) {
      logger.error(`Error getting user email for ${userId}: ${error.message}`);
      return null;
    }
  }

  // Helper method to get user emails from ObjectIds
  async getUserEmails(userIds) {
    try {
      if (!Array.isArray(userIds) || userIds.length === 0) {
        return [];
      }
      const normalized = userIds.filter(Boolean).map((v) => v.toString());
      const emails = normalized.filter((v) => v.includes("@"));
      const ids = normalized.filter((v) => !v.includes("@"));
      let emailsFromIds = [];
      if (ids.length > 0) {
        const users = await model.User.find({ _id: { $in: ids } });
        emailsFromIds = users.map((user) => user.emailId).filter(Boolean);
      }
      return [...new Set([...emails, ...emailsFromIds])];
    } catch (error) {
      logger.error(`Error getting user emails: ${error.message}`);
      return [];
    }
  }

  // Helper method to get user ID from email
  async getUserIdFromEmail(email) {
    try {
      const user = await model.User.findOne({ emailId: email });
      return user ? user._id.toString() : null;
    } catch (error) {
      logger.error(
        `Error getting user ID for email ${email}: ${error.message}`
      );
      return null;
    }
  }

  // Helper method to get user IDs from emails
  async getUserIdsFromEmails(emails) {
    try {
      const users = await model.User.find({ emailId: { $in: emails } });
      return users.map((user) => user._id.toString()).filter(Boolean);
    } catch (error) {
      logger.error(`Error getting user IDs from emails: ${error.message}`);
      return [];
    }
  }

  // Save notification to database
  async saveNotificationToDatabase(notificationData) {
    try {
      const notification = new model.Notification(notificationData);
      const savedNotification = await notification.save();
      logger.info(`Notification saved to database: ${savedNotification._id}`);
      return savedNotification;
    } catch (error) {
      logger.error(`Error saving notification to database: ${error.message}`);
      throw error;
    }
  }

  // Send notification when a new group is created
  async sendGroupCreatedNotification(groupData, groupOwner) {
    try {
      // Normalize owner email
      const ownerEmail =
        groupOwner && groupOwner.includes("@")
          ? groupOwner
          : await this.getUserEmail(groupOwner);

      // Get emails of all group members including owner
      const memberEmailsOnly = groupData.groupMembers;
      const allEmails = [
        ...new Set([...(memberEmailsOnly || []), ownerEmail].filter(Boolean)),
      ];

      console.log("Email:--------------", ownerEmail, memberEmailsOnly);

      logger.info(
        `Sending group creation notifications to ${
          allEmails.length
        } users: ${allEmails.join(", ")}`
      );

      // Create and save notifications for each user
      for (const memberEmail of allEmails) {
        const memberUserId = await this.getUserIdFromEmail(memberEmail);
        if (memberUserId) {
          const notificationData = {
            userId: memberUserId,
            type: "group_created",
            title: "New Group Created",
            description: `You are a member of "${groupData.groupName}" group`,
            groupId: groupData._id.toString(),
            groupName: groupData.groupName,
            priority: "medium",
          };

          // Save to database
          logger.info(`Saving notification to database for user: ${memberEmail}`);
          const savedNotification = await this.saveNotificationToDatabase(
            notificationData
          );
          logger.info(`Notification saved with ID: ${savedNotification._id}`);

          // Send real-time notification
          const notification = {
            id: savedNotification._id.toString(),
            type: savedNotification.type,
            title: savedNotification.title,
            description: savedNotification.description,
            groupId: savedNotification.groupId,
            groupName: savedNotification.groupName,
            createdAt: savedNotification.createdAt,
            isUnRead: savedNotification.isUnRead,
            priority: savedNotification.priority,
          };

          logger.info(`Sending real-time notification to: ${memberEmail}`);
          this.ws.sendNotificationToUser(memberEmail, notification);
        }
      }

      logger.info(
        `Group creation notification sent to ${allEmails.length} users`
      );

      return { success: true, notifiedCount: allEmails.length };
    } catch (error) {
      logger.error(
        `Error sending group created notification: ${error.message}`
      );
      throw error;
    }
  }

  // Send notification when a member is added to a group
  async sendMemberAddedNotification(groupData, addedMember, addedBy) {
    try {
      // Get the added member's email
      const memberEmail =
        addedMember && addedMember.includes("@")
          ? addedMember
          : await this.getUserEmail(addedMember);
      const addedByEmail =
        addedBy && addedBy.includes("@")
          ? addedBy
          : await this.getUserEmail(addedBy);
      const memberUserId = memberEmail
        ? await this.getUserIdFromEmail(memberEmail)
        : null;

      if (memberEmail && memberUserId) {
        const notificationData = {
          userId: memberUserId,
          type: "member_added",
          title: "Added to Group",
          description: `You have been added to "${
            groupData.groupName
          }" group by ${addedByEmail || "Owner"}`,
          groupId: groupData._id.toString(),
          groupName: groupData.groupName,
          addedBy: addedByEmail || addedBy,
          priority: "medium",
        };

        // Save to database
        const savedNotification = await this.saveNotificationToDatabase(
          notificationData
        );

        // Send real-time notification
        const notification = {
          id: savedNotification._id.toString(),
          type: savedNotification.type,
          title: savedNotification.title,
          description: savedNotification.description,
          groupId: savedNotification.groupId,
          groupName: savedNotification.groupName,
          addedBy: savedNotification.addedBy,
          createdAt: savedNotification.createdAt,
          isUnRead: savedNotification.isUnRead,
          priority: savedNotification.priority,
        };

        this.ws.sendNotificationToUser(memberEmail, notification);
        logger.info(`Member added notification sent to ${memberEmail}`);
      } else {
        logger.warn(`Could not find email for member ${addedMember}`);
      }

      return { success: true, notifiedCount: memberEmail ? 1 : 0 };
    } catch (error) {
      logger.error(`Error sending member added notification: ${error.message}`);
      throw error;
    }
  }

  // Send notification when a member is removed from a group
  async sendMemberRemovedNotification(groupData, removedMember, removedBy) {
    try {
      // Get the removed member's email
      const memberEmail =
        removedMember && removedMember.includes("@")
          ? removedMember
          : await this.getUserEmail(removedMember);
      const removedByEmail =
        removedBy && removedBy.includes("@")
          ? removedBy
          : await this.getUserEmail(removedBy);
      const memberUserId = memberEmail
        ? await this.getUserIdFromEmail(memberEmail)
        : null;

      if (memberEmail && memberUserId) {
        const notificationData = {
          userId: memberUserId,
          type: "member_removed",
          title: "Removed from Group",
          description: `You have been removed from "${
            groupData.groupName
          }" group by ${removedByEmail || "Owner"}`,
          groupId: groupData._id.toString(),
          groupName: groupData.groupName,
          removedBy: removedByEmail || removedBy,
          priority: "high",
        };

        // Save to database
        const savedNotification = await this.saveNotificationToDatabase(
          notificationData
        );

        // Send real-time notification
        const notification = {
          id: savedNotification._id.toString(),
          type: savedNotification.type,
          title: savedNotification.title,
          description: savedNotification.description,
          groupId: savedNotification.groupId,
          groupName: savedNotification.groupName,
          removedBy: savedNotification.removedBy,
          createdAt: savedNotification.createdAt,
          isUnRead: savedNotification.isUnRead,
          priority: savedNotification.priority,
        };

        this.ws.sendNotificationToUser(memberEmail, notification);
        logger.info(`Member removed notification sent to ${memberEmail}`);
      } else {
        logger.warn(`Could not find email for member ${removedMember}`);
      }

      return { success: true, notifiedCount: memberEmail ? 1 : 0 };
    } catch (error) {
      logger.error(
        `Error sending member removed notification: ${error.message}`
      );
      throw error;
    }
  }

  // Send notification when an expense is added
  async sendExpenseAddedNotification(groupData, expenseData, addedBy) {
    try {
      // Get emails of all group members except the person who added the expense
      const allEmails = await this.getUserEmails(groupData.groupMembers || []);
      const addedByEmail =
        addedBy && addedBy.includes("@")
          ? addedBy
          : await this.getUserEmail(addedBy);
      const memberEmails = (allEmails || []).filter(
        (e) => e && e !== addedByEmail
      );

      logger.info(
        `Sending expense notifications to ${
          memberEmails.length
        } members: ${memberEmails.join(", ")}`
      );

      // Create and save notifications for each member
      for (const memberEmail of memberEmails) {
        const memberUserId = await this.getUserIdFromEmail(memberEmail);
        if (memberUserId) {
          const notificationData = {
            userId: memberUserId,
            type: "expense_added",
            title: "New Expense Added",
            description: `New expense "${
              expenseData.expenseName || expenseData.expenseTitle
            }" added to "${groupData.groupName}" by ${
              addedByEmail || "member"
            }`,
            groupId: groupData._id.toString(),
            groupName: groupData.groupName,
            expenseId: expenseData._id.toString(),
            expenseTitle: expenseData.expenseName || expenseData.expenseTitle,
            amount: expenseData.expenseAmount,
            addedBy: addedByEmail || addedBy,
            priority: "medium",
          };

          // Save to database
          const savedNotification = await this.saveNotificationToDatabase(
            notificationData
          );

          // Send real-time notification
          const notification = {
            id: savedNotification._id.toString(),
            type: savedNotification.type,
            title: savedNotification.title,
            description: savedNotification.description,
            groupId: savedNotification.groupId,
            groupName: savedNotification.groupName,
            expenseId: savedNotification.expenseId,
            expenseTitle: savedNotification.expenseTitle,
            amount: savedNotification.amount,
            addedBy: savedNotification.addedBy,
            createdAt: savedNotification.createdAt,
            isUnRead: savedNotification.isUnRead,
            priority: savedNotification.priority,
          };

          this.ws.sendNotificationToUser(memberEmail, notification);
        }
      }

      logger.info(
        `Expense added notification sent to ${memberEmails.length} members`
      );

      return { success: true, notifiedCount: memberEmails.length };
    } catch (error) {
      logger.error(
        `Error sending expense added notification: ${error.message}`
      );
      throw error;
    }
  }

  // Send notification when a settlement is made
  async sendSettlementNotification(groupData, settlementData, settledBy) {
    try {
      // Get emails of all group members
      const memberEmails = await this.getUserEmails(
        groupData.groupMembers || []
      );
      const settledByEmail =
        settledBy && settledBy.includes("@")
          ? settledBy
          : await this.getUserEmail(settledBy);

      logger.info(
        `Sending settlement notifications to ${
          memberEmails.length
        } members: ${memberEmails.join(", ")}`
      );

      // Create and save notifications for each member
      for (const memberEmail of memberEmails) {
        const memberUserId = await this.getUserIdFromEmail(memberEmail);
        if (memberUserId) {
          const notificationData = {
            userId: memberUserId,
            type: "settlement_made",
            title: "Settlement Made",
            description: `Settlement of ${
              settlementData.settleAmount
            } made in "${groupData.groupName}" by ${
              settledByEmail || "member"
            }`,
            groupId: groupData._id.toString(),
            groupName: groupData.groupName,
            settlementId: settlementData._id.toString(),
            amount: settlementData.settleAmount,
            settledBy: settledByEmail || settledBy,
            priority: "low",
          };

          // Save to database
          const savedNotification = await this.saveNotificationToDatabase(
            notificationData
          );

          // Send real-time notification
          const notification = {
            id: savedNotification._id.toString(),
            type: savedNotification.type,
            title: savedNotification.title,
            description: savedNotification.description,
            groupId: savedNotification.groupId,
            groupName: savedNotification.groupName,
            settlementId: savedNotification.settlementId,
            amount: savedNotification.amount,
            settledBy: savedNotification.settledBy,
            createdAt: savedNotification.createdAt,
            isUnRead: savedNotification.isUnRead,
            priority: savedNotification.priority,
          };

          this.ws.sendNotificationToUser(memberEmail, notification);
        }
      }

      logger.info(`Settlement notification sent to group ${groupData._id}`);

      return { success: true, notifiedCount: memberEmails.length };
    } catch (error) {
      logger.error(`Error sending settlement notification: ${error.message}`);
      throw error;
    }
  }

  // Send custom notification
  async sendCustomNotification(userIds, notificationData) {
    try {
      const notification = {
        id: this.generateNotificationId(),
        type: "custom",
        title: notificationData.title,
        description: notificationData.description,
        createdAt: new Date(),
        isUnRead: true,
        priority: notificationData.priority || "medium",
        ...notificationData,
      };

      this.ws.sendNotificationToUsers(userIds, notification);

      logger.info(`Custom notification sent to ${userIds.length} users`);

      return notification;
    } catch (error) {
      logger.error(`Error sending custom notification: ${error.message}`);
      throw error;
    }
  }

  // Generate unique notification ID
  generateNotificationId() {
    return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Mark notification as read (for future use)
  markNotificationAsRead(notificationId, userId) {
    // This would typically update a database
    logger.info(`Notification ${notificationId} marked as read by ${userId}`);
  }
}

module.exports = NotificationService;
