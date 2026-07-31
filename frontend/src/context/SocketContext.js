import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import io from 'socket.io-client';
import { useAuth } from './AuthContext';

const SocketContext = createContext(null);

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === null) {
    return { socket: null, isConnected: false };
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user } = useAuth();
  const socketRef = useRef(null);

  useEffect(() => {
    if (!user) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    console.log('🔄 Connecting to socket server...');

    try {
      // Use the same configuration as the test HTML
      const newSocket = io('http://localhost:5000', {
        transports: ['websocket', 'polling'],
        withCredentials: true,
        reconnection: true,
        reconnectionAttempts: 10,
        reconnectionDelay: 1000,
        reconnectionDelayMax: 5000,
        timeout: 20000,
        forceNew: true
      });
      
      socketRef.current = newSocket;
      setSocket(newSocket);

      newSocket.on('connect', () => {
        console.log('✅ Socket connected successfully!', newSocket.id);
        setIsConnected(true);
        newSocket.emit('join-room', `user-${user._id}`);
        newSocket.emit('join-room', `role-${user.role}`);
      });

      newSocket.on('connection-test', (data) => {
        console.log('📡 Connection test received:', data);
      });

      newSocket.on('disconnect', (reason) => {
        console.log('🔌 Socket disconnected:', reason);
        setIsConnected(false);
      });

      newSocket.on('connect_error', (error) => {
        console.error('❌ Socket connection error:', error.message);
        setIsConnected(false);
      });

      newSocket.on('reconnect', (attemptNumber) => {
        console.log(`🔄 Socket reconnected after ${attemptNumber} attempts`);
        setIsConnected(true);
        newSocket.emit('join-room', `user-${user._id}`);
        newSocket.emit('join-room', `role-${user.role}`);
      });

      return () => {
        if (newSocket) {
          newSocket.disconnect();
          setSocket(null);
          setIsConnected(false);
        }
      };
    } catch (error) {
      console.error('❌ Failed to create socket connection:', error);
      setSocket(null);
      setIsConnected(false);
    }
  }, [user]);

  const value = {
    socket,
    isConnected
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};