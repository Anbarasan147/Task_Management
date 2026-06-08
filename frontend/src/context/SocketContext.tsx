import React, { createContext, useContext, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import api from '../services/api';

interface SocketContextType {
  socket: Socket | null;
  socketId: string | null;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [socketId, setSocketId] = useState<string | null>(null);

  useEffect(() => {
    // Connect to backend via relative path (proxied by Vite server)
    const socketInstance = io({
      autoConnect: true,
      transports: ['websocket'],
    });

    socketInstance.on('connect', () => {
      console.log('Real-time connection established. Socket ID:', socketInstance.id);
      setSocketId(socketInstance.id || null);
    });

    socketInstance.on('disconnect', () => {
      console.log('Real-time connection disconnected.');
      setSocketId(null);
    });

    setSocket(socketInstance);

    return () => {
      socketInstance.disconnect();
    };
  }, []);

  // Axios interceptor to automatically insert the Socket ID into headers
  // This lets the server exclude the initiator when broadcasting drag-and-drop events,
  // preventing double optimistic updates or cursor jitter.
  useEffect(() => {
    if (socketId) {
      const interceptor = api.interceptors.request.use((config) => {
        config.headers['x-socket-id'] = socketId;
        return config;
      });
      return () => {
        api.interceptors.request.eject(interceptor);
      };
    }
  }, [socketId]);

  return (
    <SocketContext.Provider value={{ socket, socketId }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export default SocketProvider;
