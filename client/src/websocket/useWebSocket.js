import { useEffect, useRef, useState, useCallback } from "react";
import { io } from "socket.io-client";
import { toast } from "react-toastify";

const useWebSocket = () => {
  const [isConnected, setIsConnected] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connectionError, setConnectionError] = useState(null);
  const [loading, setLoading] = useState(true);
  const socketRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const reconnectAttemptsRef = useRef(0);
  const maxReconnectAttempts = 5;

  // Initialize WebSocket connection
  const connect = useCallback(() => {
    try {
      // Prevent multiple connection attempts
      if (socketRef.current && socketRef.current.connected) {
        return;
      }

      // Get token from localStorage - check multiple possible locations
      let token = null;

      // First, check if profile exists and has token (these are usually the working tokens)
      const profile = localStorage.getItem("profile");
      if (profile) {
        try {
          const profileData = JSON.parse(profile);

          // Try different possible token fields from profile
          if (profileData.token) {
            token = profileData.token;
          } else if (profileData.accessToken) {
            token = profileData.accessToken;
          } else if (profileData.access_token) {
            token = profileData.access_token;
          }
        } catch (e) {
          console.warn("Failed to parse profile data:", e);
        }
      }

      // If no profile token found, check for standalone tokens
      if (!token) {
        token =
          localStorage.getItem("token") ||
          localStorage.getItem("accessToken") ||
          localStorage.getItem("access_token");
      }

      if (!token) {
        setIsConnected(false);
        setConnectionError("No authentication token found");
        return;
      }

      // Clear any existing connection
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }

      // Clear any existing reconnect timeout
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }

      setConnectionError(null);

      // Create new connection
      socketRef.current = io(
        process.env.REACT_APP_WS_URL || "http://localhost:3001",
        {
          auth: { token },
          transports: ["websocket", "polling"],
          timeout: 20000,
          reconnection: false, // We'll handle reconnection manually
          forceNew: true,
        }
      );

      // Connection events
      socketRef.current.on("connect", () => {
        setIsConnected(true);
        setConnectionError(null);
        reconnectAttemptsRef.current = 0;

        // Clear any existing reconnect timeout
        if (reconnectTimeoutRef.current) {
          clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = null;
        }
      });

      socketRef.current.on("disconnect", (reason) => {
        setIsConnected(false);

        // Only attempt to reconnect if not manually disconnected and under max attempts
        if (
          reason !== "io client disconnect" &&
          reason !== "io server disconnect" &&
          reconnectAttemptsRef.current < maxReconnectAttempts
        ) {
          reconnectAttemptsRef.current += 1;
          const delay = Math.min(
            1000 * Math.pow(2, reconnectAttemptsRef.current),
            10000
          );

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        } else if (reconnectAttemptsRef.current >= maxReconnectAttempts) {
          setConnectionError(
            "Max reconnection attempts reached. Please refresh the page."
          );
        }
      });

      socketRef.current.on("connect_error", (error) => {
        setIsConnected(false);

        // Set specific error messages
        if (error.message.includes("Authentication error")) {
          setConnectionError("Authentication failed. Please login again.");
        } else if (error.message.includes("xhr poll error")) {
          setConnectionError("Connection failed. Check if server is running.");
        } else {
          setConnectionError(`Connection failed: ${error.message}`);
        }
      });

      // Notification events
      socketRef.current.on("notification", (notification) => {
        handleNewNotification(notification);
      });

      socketRef.current.on("group-notification", (notification) => {
        handleNewNotification(notification);
      });
    } catch (error) {
      setIsConnected(false);
      setConnectionError(`Setup error: ${error.message}`);
    }
  }, []);

  // Handle new notification
  const handleNewNotification = useCallback((notification) => {
    setNotifications((prev) => [notification, ...prev]);
    setUnreadCount((prev) => prev + 1);

    // Show toast notification
    toast.info(notification.title, {
      description: notification.description,
      duration: 5000,
      position: "top-right",
    });
  }, []);

  // Get user ID from token
  const getUserIdFromToken = useCallback((token) => {
    try {

      if (!token || token.split(".").length !== 3) {
        console.error("Invalid token format");
        return null;
      }

      const payload = JSON.parse(atob(token.split(".")[1]));

      // Try different possible user ID fields
      const userId =
        payload.emailId ||
        payload.email ||
        payload.userId ||
        payload.id ||
        payload.sub;

      if (!userId) {
        console.error("No user ID found in token payload");
      }

      return userId;
    } catch (error) {
      console.error("Error parsing token:", error);
      console.error("Token length:", token?.length);
      console.error("Token parts:", token?.split(".")?.length);
      return null;
    }
  }, []);

  // Join a group room
  const joinGroup = useCallback(
    (groupId) => {
      if (socketRef.current && isConnected) {
        socketRef.current.emit("join-group", groupId);
      }
    },
    [isConnected]
  );

  // Leave a group room
  const leaveGroup = useCallback(
    (groupId) => {
      if (socketRef.current && isConnected) {
        socketRef.current.emit("leave-group", groupId);
      }
    },
    [isConnected]
  );

  // Fetch notifications from API
  const fetchNotifications = useCallback(async () => {
    try {
      // Get token from profile first, then fallback to localStorage
      let token = null;
      let userId = null;

      const profile = localStorage.getItem("profile");
      if (profile) {
        try {
          const profileData = JSON.parse(profile);
          token =
            profileData.token ||
            profileData.accessToken ||
            profileData.access_token;

          // Try to get userId directly from profile
          userId = profileData.userId;
        } catch (e) {
          console.warn("Failed to parse profile data:", e);
        }
      }

      if (!token) {
        token =
          localStorage.getItem("token") ||
          localStorage.getItem("accessToken") ||
          localStorage.getItem("access_token");
      }

      if (!token) {
        console.warn("No token found for fetching notifications");
        setLoading(false);
        return;
      }

      // If we don't have userId from profile, try to extract from token
      if (!userId) {
        userId = getUserIdFromToken(token);
      }

      if (!userId) {
        console.warn("Could not extract user ID from token or profile");
        setLoading(false);
        return;
      }

      const apiUrl = process.env.REACT_APP_API_URL || "http://localhost:3001";
      const url = `${apiUrl}/api/notifications/user/${userId}`;

      const response = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      });


      if (response.ok) {
        const data = await response.json();

        setNotifications(data.notifications || []);
        const unreadCount =
          data.notifications?.filter((n) => n.isUnRead).length || 0;
        setUnreadCount(unreadCount);
      } else {
        console.error("Failed to fetch notifications:", response.status);
        const errorText = await response.text();
        console.error("Error response:", errorText);
      }
    } catch (error) {
      console.error("Error fetching notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [getUserIdFromToken]);

  // Mark notification as read
  const markAsRead = useCallback(async (notificationId) => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("access_token");

      if (!token) {
        return;
      }

      const response = await fetch(
        `${
          process.env.REACT_APP_API_URL || "http://localhost:3001"
        }/api/notifications/read/${notificationId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notif) =>
            notif.id === notificationId || notif._id === notificationId
              ? { ...notif, isUnRead: false }
              : notif
          )
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch (error) {
      // Silent error handling
    }
  }, []);

  // Mark all notifications as read
  const markAllAsRead = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("access_token");

      if (!token) {
        return;
      }

      const userId = getUserIdFromToken(token);
      const response = await fetch(
        `${
          process.env.REACT_APP_API_URL || "http://localhost:3001"
        }/api/notifications/read-all/${userId}`,
        {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        setNotifications((prev) =>
          prev.map((notif) => ({ ...notif, isUnRead: false }))
        );
        setUnreadCount(0);
      }
    } catch (error) {
      // Silent error handling
    }
  }, [getUserIdFromToken]);

  // Clear all notifications (delete all)
  const clearNotifications = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("access_token");

      if (!token) {
        return;
      }

      const userId = getUserIdFromToken(token);
      const response = await fetch(
        `${
          process.env.REACT_APP_API_URL || "http://localhost:3001"
        }/api/notifications/user/${userId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        setNotifications([]);
        setUnreadCount(0);
      }
    } catch (error) {
      // Silent error handling
    }
  }, [getUserIdFromToken]);

  // Delete a single notification by id
  const deleteNotification = useCallback(async (notificationId) => {
    try {
      const token =
        localStorage.getItem("token") ||
        localStorage.getItem("accessToken") ||
        localStorage.getItem("access_token");

      if (!token) {
        return;
      }

      const response = await fetch(
        `${process.env.REACT_APP_API_URL || "http://localhost:3001"}/api/notifications/${notificationId}`,
        {
          method: "DELETE",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        }
      );

      if (response.ok) {
        setNotifications((prev) => prev.filter((n) => (n.id || n._id) !== notificationId));
        setUnreadCount((prev) => {
          const deleted = notifications.find((n) => (n.id || n._id) === notificationId);
          return deleted && deleted.isUnRead ? Math.max(0, prev - 1) : prev;
        });
      }
    } catch (error) {
      // Silent error handling
    }
  }, [notifications]);

  // Disconnect WebSocket
  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    setIsConnected(false);

    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  // Initialize connection on mount
  useEffect(() => {
    connect();
    fetchNotifications();

    // Cleanup on unmount
    return () => {
      disconnect();
    };
  }, [connect, disconnect, fetchNotifications]);

  // Cleanup reconnect timeout on unmount
  useEffect(() => {
    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
    };
  }, []);

  // Removed test/debug functions

  return {
    isConnected,
    notifications,
    unreadCount,
    connectionError,
    loading,
    joinGroup,
    leaveGroup,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    deleteNotification,
    connect,
    disconnect,
    fetchNotifications,
  };
};

export default useWebSocket;
