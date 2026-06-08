import { Server as SocketIOServer, Socket } from 'socket.io';
import { Server as HTTPServer } from 'http';

class SocketService {
  private io: SocketIOServer | null = null;

  /**
   * Initialize Socket.io server with CORS configuration
   */
  public init(server: HTTPServer, corsOrigin: string) {
    this.io = new SocketIOServer(server, {
      cors: {
        origin: corsOrigin,
        methods: ['GET', 'POST', 'PUT', 'DELETE'],
        credentials: true
      }
    });

    this.io.on('connection', (socket: Socket) => {
      console.log(`Socket connected: ${socket.id}`);

      // Allow a client to join a specific project's real-time room
      socket.on('join-project', (projectId: string) => {
        socket.join(projectId);
        console.log(`Socket ${socket.id} joined project room: ${projectId}`);
      });

      // Allow a client to leave a specific project's room
      socket.on('leave-project', (projectId: string) => {
        socket.leave(projectId);
        console.log(`Socket ${socket.id} left project room: ${projectId}`);
      });

      socket.on('disconnect', () => {
        console.log(`Socket disconnected: ${socket.id}`);
      });
    });
  }

  /**
   * Get the Socket.io server instance
   */
  public getIO(): SocketIOServer {
    if (!this.io) {
      throw new Error('Socket.io has not been initialized!');
    }
    return this.io;
  }

  /**
   * Broadcast task movement (drag and drop status/order update)
   * Sends to everyone in the project room, optionally excluding the initiator to prevent duplicate optimistic renders.
   */
  public broadcastTaskMoved(
    projectId: string, 
    data: {
      taskId: string;
      fromStatus: string;
      toStatus: string;
      updatedTasks: any[]; // Array of task objects with updated orders
    },
    senderSocketId?: string
  ) {
    if (!this.io) return;
    const target = senderSocketId ? this.io.to(projectId).except(senderSocketId) : this.io.to(projectId);
    target.emit('TASK_MOVED', data);
  }

  /**
   * Broadcast general task updates (creation, updates, deletion)
   */
  public broadcastTaskUpdated(
    projectId: string, 
    action: 'created' | 'updated' | 'deleted', 
    task: any, 
    senderSocketId?: string
  ) {
    if (!this.io) return;
    const target = senderSocketId ? this.io.to(projectId).except(senderSocketId) : this.io.to(projectId);
    target.emit('TASK_UPDATED', { action, task });
  }

  /**
   * Broadcast an activity log to everyone in the project
   */
  public broadcastActivityLogged(projectId: string, activityLog: any) {
    if (!this.io) return;
    this.io.to(projectId).emit('ACTIVITY_LOGGED', activityLog);
  }
}

export const socketService = new SocketService();
export default socketService;
