# WebSocket Real-time Notifications System

This folder contains the WebSocket implementation for real-time notifications in the Expense Split App.

## Overview

The WebSocket system provides real-time notifications for various events in the app:
- Group creation
- Member addition/removal
- Expense addition
- Settlement updates

## Architecture

### Backend Components

#### 1. `server.js` - WebSocket Server
- Manages WebSocket connections
- Handles authentication via JWT tokens
- Manages user rooms and group rooms
- Provides methods for sending notifications

#### 2. `notificationService.js` - Notification Service
- Creates and sends different types of notifications
- Integrates with the WebSocket server
- Handles notification formatting and delivery

### Frontend Components

#### 1. `useWebSocket.js` - React Hook
- Manages WebSocket connection state
- Handles reconnection logic
- Manages notifications state
- Provides methods for notification management

#### 2. `NotificationPopover.jsx` - Notification Component
- Displays notification bell with badge
- Shows notification popover
- Handles notification interactions

#### 3. `WebSocketProvider.jsx` - Context Provider
- Provides WebSocket context throughout the app
- Manages global WebSocket state

## Features

### Real-time Notifications
- **Group Created**: Notifies all members when a new group is created
- **Member Added**: Notifies newly added members
- **Member Removed**: Notifies removed members
- **Expense Added**: Notifies group members about new expenses
- **Settlement Made**: Notifies group about settlements

### Connection Management
- Automatic reconnection on connection loss
- JWT-based authentication
- Connection status indicators
- Error handling and user feedback

### Notification Management
- Mark notifications as read/unread
- Clear all notifications
- Filter notifications (all/unread/read)
- Priority-based notification display

## Usage

### Backend Integration

The WebSocket server is automatically initialized when the main server starts:

```javascript
// In app.js
const WebSocketServer = require('./websocket/server');
const websocketServer = new WebSocketServer(server);
global.websocketServer = websocketServer;
```

### Sending Notifications

```javascript
// In your component/service
const NotificationService = require('../websocket/notificationService');
const notificationService = new NotificationService(global.websocketServer);

await notificationService.sendGroupCreatedNotification(groupData, groupOwner);
```

### Frontend Integration

```javascript
// In your React component
import { useWebSocketContext } from '../websocket/WebSocketProvider';

const { notifications, unreadCount, joinGroup } = useWebSocketContext();
```

## Configuration

### Environment Variables
- `JWT_SECRET`: Secret key for JWT verification
- `NODE_ENV`: Environment (production/development)

### WebSocket Settings
- **Port**: Same as main server (default: 3001)
- **CORS**: Configured for development and production
- **Transports**: WebSocket with polling fallback
- **Reconnection**: Automatic with exponential backoff

## Security

- JWT token authentication required for all connections
- User isolation via personal rooms
- Group-based access control
- Input validation and sanitization

## Performance

- Efficient room-based message delivery
- Connection pooling and management
- Minimal memory footprint
- Scalable architecture

## Troubleshooting

### Common Issues

1. **Connection Failed**
   - Check if the main server is running
   - Verify JWT token validity
   - Check CORS configuration

2. **Notifications Not Received**
   - Verify WebSocket connection status
   - Check if user is in correct rooms
   - Verify notification service integration

3. **Authentication Errors**
   - Ensure JWT_SECRET is set
   - Check token format and expiration
   - Verify token extraction logic

### Debug Mode

Enable debug logging by setting the log level in your logger configuration.

## Future Enhancements

- Persistent notification storage
- Push notifications for mobile
- Notification preferences
- Advanced filtering and search
- Notification analytics
- Multi-language support

## Dependencies

### Backend
- `socket.io`: WebSocket server implementation
- `jsonwebtoken`: JWT verification

### Frontend
- `socket.io-client`: WebSocket client
- `react-toastify`: Toast notifications

## Testing

The WebSocket system can be tested by:
1. Creating groups with multiple users
2. Adding/removing group members
3. Adding expenses to groups
4. Monitoring notification delivery
5. Testing connection resilience

## Support

For issues or questions about the WebSocket implementation, check:
1. Server logs for backend errors
2. Browser console for frontend errors
3. Network tab for connection issues
4. WebSocket connection status in the UI





