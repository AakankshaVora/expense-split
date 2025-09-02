import React, { createContext, useContext, useEffect } from 'react';
import useWebSocket from './useWebSocket';

const WebSocketContext = createContext();

export const useWebSocketContext = () => {
  const context = useContext(WebSocketContext);
  if (!context) {
    throw new Error('useWebSocketContext must be used within a WebSocketProvider');
  }
  return context;
};

export const WebSocketProvider = ({ children }) => {
  const websocket = useWebSocket();

  useEffect(() => {
    if (websocket.isConnected) {
      
    }
  }, [websocket.isConnected]);

  return (
    <WebSocketContext.Provider value={websocket}>
      {children}
    </WebSocketContext.Provider>
  );
};





