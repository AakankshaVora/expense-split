import { useState } from "react";
import {
  Box,
  Container,
  Typography,
  Card,
  CardContent,
  List,
  ListItem,
  ListItemText,
  ListItemAvatar,
  Avatar,
  Chip,
  Button,
  Divider,
  IconButton,
  Tooltip,
  Alert,
  CircularProgress,
  Grid,
  Paper,
} from "@mui/material";
import { Helmet } from "react-helmet-async";
import Iconify from "../Iconify";
import useWebSocket from "../../websocket/useWebSocket";
import { fToNow } from "../../utils/formatTime";

export default function NotificationsPage() {
  const {
    notifications,
    unreadCount,
    isConnected,
    connectionError,
    loading,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    deleteNotification,
  } = useWebSocket();

  const [filter, setFilter] = useState("all"); // all, unread, read

  const filteredNotifications = notifications.filter((notification) => {
    if (filter === "unread") return notification.isUnRead;
    if (filter === "read") return !notification.isUnRead;
    return true;
  });

  const getNotificationIcon = (type) => {
    switch (type) {
      case "group_created":
        return (
          <img alt="group" src="/static/icons/ic_notification_package.svg" />
        );
      case "member_added":
        return (
          <img alt="member" src="/static/icons/ic_notification_chat.svg" />
        );
      case "member_removed":
        return (
          <img alt="removed" src="/static/icons/ic_notification_shipping.svg" />
        );
      case "expense_added":
        return (
          <img alt="expense" src="/static/icons/ic_notification_mail.svg" />
        );
      case "settlement_made":
        return (
          <img
            alt="settlement"
            src="/static/icons/ic_notification_package.svg"
          />
        );
      default:
        return (
          <img
            alt="notification"
            src="/static/icons/ic_notification_chat.svg"
          />
        );
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case "high":
        return "error";
      case "medium":
        return "warning";
      case "low":
        return "info";
      default:
        return "default";
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case "group_created":
        return "Group Created";
      case "member_added":
        return "Member Added";
      case "member_removed":
        return "Member Removed";
      case "expense_added":
        return "Expense Added";
      case "settlement_made":
        return "Settlement Made";
      default:
        return "Notification";
    }
  };

  const handleNotificationClick = (notification) => {
    if (notification.isUnRead) {
      markAsRead(notification.id || notification._id);
    }

    // Handle navigation based on notification type
    if (notification.groupId) {
      // Navigate to group - using the correct relative path structure
      window.location.href = `/dashboard/groups/view/${notification.groupId}`;
    }
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead();
  };

  const handleClearAll = () => {
    clearNotifications();
  };

  return (
    <>
      <Helmet>
        <title>Notifications | Expense Split App</title>
      </Helmet>

      <Container maxWidth="lg">
        <Box sx={{ py: 3 }}>
          <Typography variant="h4" sx={{ mb: 3 }}>
            Notifications
          </Typography>

          {/* Connection Status */}
          {!isConnected && (
            <Alert severity="warning" sx={{ mb: 3 }}>
              {connectionError || "Connection lost. Trying to reconnect..."}
            </Alert>
          )}

          {connectionError &&
            connectionError.includes("Max reconnection attempts") && (
              <Alert severity="error" sx={{ mb: 3 }}>
                {connectionError}
                <Button
                  size="small"
                  onClick={() => window.location.reload()}
                  sx={{ ml: 1 }}
                >
                  Refresh Page
                </Button>
              </Alert>
            )}

          {/* Stats and Actions */}
          <Grid container spacing={3} sx={{ mb: 3 }}>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2, textAlign: "center" }}>
                <Typography variant="h6" color="primary">
                  {notifications.length}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Total Notifications
                </Typography>
              </Paper>
            </Grid>
            <Grid item xs={12} md={4}>
              <Paper sx={{ p: 2, textAlign: "center" }}>
                <Typography variant="h6" color="error">
                  {unreadCount}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Unread Notifications
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          {/* Filter and Action Buttons */}
          <Box
            sx={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              mb: 3,
            }}
          >
            <Box sx={{ display: "flex", gap: 1 }}>
              <Button
                variant={filter === "all" ? "contained" : "outlined"}
                onClick={() => setFilter("all")}
                size="small"
              >
                All ({notifications.length})
              </Button>
              <Button
                variant={filter === "unread" ? "contained" : "outlined"}
                onClick={() => setFilter("unread")}
                size="small"
              >
                Unread ({unreadCount})
              </Button>
              <Button
                variant={filter === "read" ? "contained" : "outlined"}
                onClick={() => setFilter("read")}
                size="small"
              >
                Read ({notifications.length - unreadCount})
              </Button>
            </Box>

            <Box sx={{ display: "flex", gap: 1 }}>
              {unreadCount > 0 && (
                <Button
                  variant="outlined"
                  startIcon={<Iconify icon="eva:done-all-fill" />}
                  onClick={handleMarkAllAsRead}
                  size="small"
                >
                  Mark All as Read
                </Button>
              )}
              {notifications.length > 0 && (
                <Button
                  variant="outlined"
                  color="error"
                  startIcon={<Iconify icon="eva:trash-2-fill" />}
                  onClick={handleClearAll}
                  size="small"
                >
                  Clear All
                </Button>
              )}
            </Box>
          </Box>

          {/* Notifications List */}
          <Card>
            <CardContent sx={{ p: 0 }}>
              {loading ? (
                <Box sx={{ py: 8, textAlign: "center" }}>
                  <CircularProgress size={48} sx={{ mb: 2 }} />
                  <Typography variant="h6" color="text.disabled" sx={{ mb: 1 }}>
                    Loading notifications...
                  </Typography>
                </Box>
              ) : filteredNotifications.length === 0 ? (
                <Box sx={{ py: 8, textAlign: "center" }}>
                  <Iconify
                    icon="eva:bell-off-fill"
                    width={64}
                    height={64}
                    sx={{ color: "text.disabled", mb: 2 }}
                  />
                  <Typography variant="h6" color="text.disabled" sx={{ mb: 1 }}>
                    No notifications found
                  </Typography>
                  <Typography variant="body2" color="text.secondary">
                    {filter === "all"
                      ? "You don't have any notifications yet."
                      : `No ${filter} notifications found.`}
                  </Typography>
                </Box>
              ) : (
                <List sx={{ p: 0 }}>
                  {filteredNotifications.map((notification, index) => (
                    <Box key={notification.id || notification._id}>
                      <ListItem
                        sx={{
                          py: 2,
                          px: 3,
                          cursor: "pointer",
                          "&:hover": {
                            bgcolor: "action.hover",
                          },
                          ...(notification.isUnRead && {
                            bgcolor: "action.selected",
                          }),
                        }}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <ListItemAvatar>
                          <Avatar sx={{ bgcolor: "background.neutral" }}>
                            {getNotificationIcon(notification.type)}
                          </Avatar>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Box
                              sx={{
                                display: "flex",
                                alignItems: "center",
                                gap: 1,
                                mb: 0.5,
                              }}
                            >
                              <Typography
                                variant="subtitle1"
                                sx={{ flexGrow: 1 }}
                              >
                                {notification.title}
                              </Typography>
                              <Chip
                                label={getTypeLabel(notification.type)}
                                size="small"
                                color="primary"
                                variant="outlined"
                              />
                              {notification.priority && (
                                <Chip
                                  label={notification.priority}
                                  size="small"
                                  color={getPriorityColor(
                                    notification.priority
                                  )}
                                  variant="outlined"
                                />
                              )}
                            </Box>
                          }
                          secondary={
                            <>
                              <Typography
                                variant="body2"
                                sx={{ color: "text.secondary", mb: 1 }}
                              >
                                {notification.description}
                              </Typography>
                              <Box
                                sx={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 2,
                                }}
                              >
                                <Typography
                                  variant="caption"
                                  sx={{
                                    display: "flex",
                                    alignItems: "center",
                                    color: "text.disabled",
                                  }}
                                >
                                  <Iconify
                                    icon="eva:clock-outline"
                                    sx={{ mr: 0.5, width: 16, height: 16 }}
                                  />
                                  {fToNow(new Date(notification.createdAt))}
                                </Typography>
                                {notification.groupName && (
                                  <Typography
                                    variant="caption"
                                    sx={{
                                      display: "flex",
                                      alignItems: "center",
                                      color: "text.disabled",
                                    }}
                                  >
                                    <Iconify
                                      icon="clarity:group-solid"
                                      sx={{ mr: 0.5, width: 16, height: 16 }}
                                    />
                                    {notification.groupName}
                                  </Typography>
                                )}
                              </Box>
                            </>
                          }
                        />
                        <Tooltip title="Delete notification">
                          <IconButton
                            size="small"
                            color="error"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteNotification(notification.id || notification._id);
                            }}
                          >
                            <Iconify icon="eva:trash-2-fill" />
                          </IconButton>
                        </Tooltip>
                        {notification.isUnRead && (
                          <Box
                            sx={{
                              width: 12,
                              height: 12,
                              borderRadius: "50%",
                              bgcolor: "primary.main",
                              ml: 1,
                            }}
                          />
                        )}
                      </ListItem>
                      {index < filteredNotifications.length - 1 && <Divider />}
                    </Box>
                  ))}
                </List>
              )}
            </CardContent>
          </Card>
        </Box>
      </Container>
    </>
  );
}
