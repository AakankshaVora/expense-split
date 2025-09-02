const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const logger = require("../helper/logger");

class WebSocketServer {
  constructor(server) {

    this.io = new Server(server, {
      cors: {
        origin:
          process.env.NODE_ENV === "production"
            ? false
            : "http://localhost:3000",
        methods: ["GET", "POST"],
      },
    });

    this.connectedUsers = new Map(); // Map to store user connections

    this.setupMiddleware();

    this.setupEventHandlers();
  }

  setupMiddleware() {
    this.io.use((socket, next) => {
      try {
        const token = socket.handshake.auth.token;

        if (!token) {
          logger.error("WebSocket connection attempt without token");
          return next(new Error("Authentication error: Token required"));
        }

        // Verify JWT token

        const decoded = jwt.verify(
          token,
          process.env.ACCESS_TOKEN_SECRET || "your-secret-key"
        );

        // Handle different JWT payload formats
        let userId = null;

        if (typeof decoded === "string") {
          // If payload is a string (like email), use it directly
          userId = decoded;
        } else if (typeof decoded === "object" && decoded !== null) {
          // If payload is an object, try to extract user ID from fields
          userId =
            decoded.emailId || decoded.userId || decoded.id || decoded.email;
        } else {
          
        }

        if (!userId) {
          logger.error(
            "WebSocket authentication failed: No user ID found in token",
            decoded
          );
          return next(new Error("Authentication error: No user ID in token"));
        }

        // Set user ID for this socket
        socket.userId = userId;
        logger.info(
          `WebSocket authentication successful for user: ${socket.userId}`
        );
        next();
      } catch (error) {
        if (error.name === "JsonWebTokenError") {
          logger.error(`WebSocket JWT verification failed: ${error.message}`);
          return next(new Error("Authentication error: Invalid token"));
        } else if (error.name === "TokenExpiredError") {
          logger.error(`WebSocket JWT token expired: ${error.message}`);
          return next(new Error("Authentication error: Token expired"));
        } else {
          logger.error(`WebSocket authentication error: ${error.message}`);
          return next(
            new Error("Authentication error: Token verification failed")
          );
        }
      }
    });
  }

  setupEventHandlers() {
    this.io.on("connection", (socket) => {

      logger.info(`User connected: ${socket.userId}`);

      // Store user connection
      this.connectedUsers.set(socket.userId, socket.id);

      // Join user to their personal room
      socket.join(socket.userId);

      socket.on("disconnect", (reason) => {
        logger.info(`User disconnected: ${socket.userId}`);
        this.connectedUsers.delete(socket.userId);
      });

      socket.on("join-group", (groupId) => {
        socket.join(`group-${groupId}`);
        logger.info(`User ${socket.userId} joined group ${groupId}`);
      });

      socket.on("leave-group", (groupId) => {
        socket.leave(`group-${groupId}`);
        logger.info(`User ${socket.userId} left group ${groupId}`);
      });
    });
  }

  // Send notification to specific user
  sendNotificationToUser(userId, notification) {
    const socketId = this.connectedUsers.get(userId);
    if (socketId) {
      this.io.to(socketId).emit("notification", notification);
      logger.info(`Notification sent to user ${userId}: ${notification.title}`);
    } else {
      logger.warn(`User ${userId} not connected, notification not sent`);
    }
  }

  // Send notification to all group members
  sendNotificationToGroup(groupId, notification, excludeUserId = null) {
    this.io.to(`group-${groupId}`).emit("group-notification", {
      ...notification,
      groupId,
    });
    logger.info(
      `Group notification sent to group ${groupId}: ${notification.title}`
    );
  }

  // Send notification to multiple users
  sendNotificationToUsers(userIds, notification) {
    userIds.forEach((userId) => {
      this.sendNotificationToUser(userId, notification);
    });
  }

  // Get connected users count
  getConnectedUsersCount() {
    return this.connectedUsers.size;
  }

  // Check if user is connected
  isUserConnected(userId) {
    return this.connectedUsers.has(userId);
  }
}

module.exports = WebSocketServer;
