const http = require('http');
const WebSocketServer = require('./server');

// Create HTTP server
const server = http.createServer();

// Initialize WebSocket server
const websocketServer = new WebSocketServer(server);

// Test notification service
const NotificationService = require('./notificationService');
const notificationService = new NotificationService(websocketServer);

// Start server
const PORT = 3002;
server.listen(PORT, () => {
  console.log(`WebSocket test server running on port ${PORT}`);
  console.log('WebSocket server initialized successfully');
  
  // Test notification service
  console.log('Notification service initialized successfully');
  
  // Log connected users count
  setInterval(() => {
    const count = websocketServer.getConnectedUsersCount();
    console.log(`Connected users: ${count}`);
  }, 5000);
});

// Handle server errors
server.on('error', (error) => {
  console.error('Server error:', error);
});

process.on('SIGINT', () => {
  console.log('Shutting down server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});





