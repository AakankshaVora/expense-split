import PropTypes from 'prop-types';
import { useState, useRef } from 'react';
// @mui
import {
  Box,
  List,
  Badge,
  Button,
  Avatar,
  Tooltip,
  Divider,
  Typography,
  IconButton,
  ListItemText,
  ListItemButton,
  ListItem,
  ListItemAvatar,
  Chip,
  Alert,
  CircularProgress
} from '@mui/material';
// utils
import { fToNow } from '../utils/formatTime';
// components
import Iconify from '../components/Iconify';
import Scrollbar from '../components/Scrollbar';
import MenuPopover from '../components/MenuPopover';
import useWebSocket from './useWebSocket';

// ----------------------------------------------------------------------

export default function NotificationPopover() {
  const anchorRef = useRef(null);
  const [open, setOpen] = useState(null);
  
  const {
    notifications,
    unreadCount,
    isConnected,
    connectionError,
    loading,
    markAsRead,
    markAllAsRead,
    clearNotifications,
    deleteNotification
  } = useWebSocket();

  const handleOpen = (event) => {
    setOpen(event.currentTarget);
  };

  const handleClose = () => {
    setOpen(null);
  };

  const handleMarkAllAsRead = () => {
    markAllAsRead();
  };

  const handleClearAll = () => {
    clearNotifications();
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
    
    handleClose();
  };

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'group_created':
        return <img alt="group" src="/static/icons/ic_notification_package.svg" />;
      case 'member_added':
        return <img alt="member" src="/static/icons/ic_notification_chat.svg" />;
      case 'member_removed':
        return <img alt="removed" src="/static/icons/ic_notification_shipping.svg" />;
      case 'expense_added':
        return <img alt="expense" src="/static/icons/ic_notification_mail.svg" />;
      case 'settlement_made':
        return <img alt="settlement" src="/static/icons/ic_notification_package.svg" />;
      default:
        return <img alt="notification" src="/static/icons/ic_notification_chat.svg" />;
    }
  };

  const getPriorityColor = (priority) => {
    switch (priority) {
      case 'high':
        return 'error';
      case 'medium':
        return 'warning';
      case 'low':
        return 'info';
      default:
        return 'default';
    }
  };

  const renderNotificationItem = (notification) => (
    <ListItemButton
      key={notification.id || notification._id}
      sx={{
        py: 1.5,
        px: 2.5,
        mt: '1px',
        ...(notification.isUnRead && {
          bgcolor: 'action.selected',
        }),
      }}
      onClick={() => handleNotificationClick(notification)}
    >
      <ListItemAvatar>
        <Avatar sx={{ bgcolor: 'background.neutral' }}>
          {getNotificationIcon(notification.type)}
        </Avatar>
      </ListItemAvatar>
      <ListItemText
        primary={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>
              {notification.title}
            </Typography>
            {notification.priority && (
              <Chip
                label={notification.priority}
                size="small"
                color={getPriorityColor(notification.priority)}
                variant="outlined"
              />
            )}
          </Box>
        }
        secondary={
          <>
            <Typography variant="body2" sx={{ color: 'text.secondary', mb: 0.5 }}>
              {notification.description}
            </Typography>
            <Typography
              variant="caption"
              sx={{
                display: 'flex',
                alignItems: 'center',
                color: 'text.disabled',
              }}
            >
              <Iconify icon="eva:clock-outline" sx={{ mr: 0.5, width: 16, height: 16 }} />
              {fToNow(new Date(notification.createdAt))}
            </Typography>
          </>
        }
      />
      <Tooltip title="Delete">
        <IconButton
          size="small"
          color="error"
          onClick={(e) => {
            e.stopPropagation();
            deleteNotification(notification.id || notification._id);
          }}
        >
          <Iconify icon="eva:trash-2-fill" width={18} height={18} />
        </IconButton>
      </Tooltip>
      {notification.isUnRead && (
        <Box
          sx={{
            width: 8,
            height: 8,
            borderRadius: '50%',
            bgcolor: 'primary.main',
            ml: 1,
          }}
        />
      )}
    </ListItemButton>
  );

  return (
    <>
      <IconButton
        ref={anchorRef}
        color={open ? 'primary' : 'default'}
        onClick={handleOpen}
        sx={{ width: 40, height: 40 }}
      >
        <Badge badgeContent={unreadCount} color="error">
          <Iconify icon="eva:bell-fill" width={20} height={20} />
        </Badge>
      </IconButton>

      <MenuPopover
        open={Boolean(open)}
        anchorEl={open}
        onClose={handleClose}
        sx={{ width: 400, p: 0, mt: 1.5, ml: 0.75, pb: 0 }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', py: 2, px: 2.5 }}>
          <Box sx={{ flexGrow: 1 }}>
            <Typography variant="subtitle1">Notifications</Typography>
            <Typography variant="body2" sx={{ color: 'text.secondary' }}>
              {isConnected ? `You have ${unreadCount} unread messages` : 'Connecting...'}
            </Typography>
          </Box>

          {!isConnected && (
            <CircularProgress size={20} sx={{ mr: 1 }} />
          )}

          {unreadCount > 0 && (
            <Tooltip title="Mark all as read">
              <IconButton color="primary" onClick={handleMarkAllAsRead}>
                <Iconify icon="eva:done-all-fill" width={20} height={20} />
              </IconButton>
            </Tooltip>
          )}

          {notifications.length > 0 && (
            <Tooltip title="Clear all">
              <IconButton color="error" onClick={handleClearAll}>
                <Iconify icon="eva:trash-2-fill" width={20} height={20} />
              </IconButton>
            </Tooltip>
          )}
        </Box>

        {!isConnected && (
          <Alert severity="warning" sx={{ mx: 2, mb: 2 }}>
            {connectionError || 'Connection lost. Trying to reconnect...'}
          </Alert>
        )}

        {connectionError && connectionError.includes('Max reconnection attempts') && (
          <Alert severity="error" sx={{ mx: 2, mb: 2 }}>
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

        {loading ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <CircularProgress size={32} sx={{ mb: 1 }} />
            <Typography variant="body2" sx={{ color: 'text.disabled' }}>
              Loading notifications...
            </Typography>
          </Box>
        ) : notifications.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Iconify icon="eva:bell-off-fill" width={48} height={48} sx={{ color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" sx={{ color: 'text.disabled' }}>
              No notifications yet
            </Typography>
          </Box>
        ) : (
          <List sx={{ maxHeight: 400 }}>
            {notifications.slice(0, 5).map(renderNotificationItem)}
            
            {notifications.length > 5 && (
              <ListItem sx={{ justifyContent: 'center', py: 1 }}>
                <Typography variant="body2" sx={{ color: 'text.secondary' }}>
                  +{notifications.length - 5} more notifications
                </Typography>
              </ListItem>
            )}
          </List>
        )}

        {notifications.length > 0 && (
          <Divider>
            <Button
              size="small"
              onClick={() => window.location.href = '/dashboard/notifications'}
              sx={{ textTransform: 'none' }}
            >
              View All Notifications
            </Button>
          </Divider>
        )}
      </MenuPopover>
    </>
  );
} 