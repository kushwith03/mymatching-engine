import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { config } from '../../config/index.js';
import logger from '../../utils/logger.js';
import db from '../../database/knex.js';
import * as cookie from 'cookie';

// Define the custom socket type extending standard Socket
export interface AuthenticatedSocket extends Socket {
  user?: { id: string };
}

export const setupSocketHandlers = (io: Server) => {
  // Authentication Middleware
  io.use((socket: AuthenticatedSocket, next) => {
    try {
      const cookieHeader = socket.handshake.headers.cookie;
      if (!cookieHeader) {
        return next(new Error('Authentication error: No cookies found'));
      }

      // Parse the access_token from the cookie string using the secure cookie library
      const cookies = cookie.parse(cookieHeader);

      const token = cookies['access_token'];
      if (!token) {
        return next(new Error('Authentication error: Missing access_token'));
      }

      const payload = jwt.verify(token, config.jwt.accessSecret) as { sub: string };
      socket.user = { id: payload.sub };
      next();
    } catch (err) {
      logger.error('Socket authentication failed:', err);
      next(new Error('Authentication error: Invalid token'));
    }
  });

  // Connection Handler
  io.on('connection', (socket: AuthenticatedSocket) => {
    logger.info(`Socket connected: ${socket.id} (User: ${socket.user?.id})`);

    // Handle joining a chat room
    socket.on('join_room', async (roomId: string) => {
      try {
        if (!socket.user) return;
        const userId = socket.user.id;

        // Security Check: Ensure the user is allowed in this room
        // Rooms can be either DMs or Activities
        let room = await db('chat_rooms').where({ id: roomId }).first();
        
        // Fallback: The frontend might pass the activityId instead of the chat_room_id
        if (!room) {
          room = await db('chat_rooms').where({ reference_id: roomId }).first();
        }

        if (!room) {
          socket.emit('error', 'Room not found');
          return;
        }

        if (room.type === 'DM' || room.type === 'VETTING') {
          // Check chat_members
          const member = await db('chat_members')
            .where({ room_id: roomId, user_id: userId })
            .first();
          if (!member) {
            socket.emit('error', 'Unauthorized: Not a member of this DM');
            return;
          }
        } else if (room.type === 'ACTIVITY') {
          // Check activity_participants or if they are the host
          const activityId = room.reference_id;
          const activity = await db('activities').where({ id: activityId }).first();
          if (!activity) {
            socket.emit('error', 'Activity not found');
            return;
          }

          const isHost = activity.host_id === userId;
          const participation = await db('activity_participants')
            .where({ activity_id: activityId, user_id: userId })
            .first();
          
          if (!isHost && (!participation || participation.status !== 'APPROVED')) {
            socket.emit('error', 'Unauthorized: Not an approved participant');
            return;
          }
        }

        socket.join(`room_${room.id}`);
        logger.debug(`User ${userId} joined room_${room.id}`);
      } catch (err) {
        logger.error(`Error joining room:`, err);
        socket.emit('error', 'Internal server error while joining room');
      }
    });

    socket.on('leave_room', async (roomId: string) => {
      let room = await db('chat_rooms').where({ id: roomId }).first();
      if (!room) {
        room = await db('chat_rooms').where({ reference_id: roomId }).first();
      }
      const actualRoomId = room ? room.id : roomId;
      socket.leave(`room_${actualRoomId}`);
      logger.debug(`User ${socket.user?.id} left room_${actualRoomId}`);
    });

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected: ${socket.id}`);
    });
  });
};
