import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import * as dmService from './dm.service.js';
import * as chatService from './chat.service.js';
import * as userService from '../user/user.service.js';
import * as messageRepository from '../activity/message.repository.js';
import { io } from '../../socket.js';

export const getOrCreateDm = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const { targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ error: 'targetUserId is required' });
    }

    const roomId = await dmService.getOrCreateDmRoom(currentUserId, targetUserId);
    res.json({ roomId });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const listDms = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const dms = await dmService.listDms(currentUserId);
    res.json({ data: dms });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getUnifiedInbox = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const inbox = await chatService.getUnifiedInbox(req.user!.id);
    res.json({ data: inbox });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    next(error);
  }
};

export const getDmMessages = async (req: AuthRequest, res: Response) => {
  try {
    const roomId = req.params.roomId as string;
    const currentUserId = req.user!.id;
    const db = (await import('../../database/knex.js')).default;

    // ensure user is part of the room
    const member = await db('chat_members')
      .where({ room_id: roomId, user_id: currentUserId })
      .first();
    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    const messages = await messageRepository.listByRoom(roomId);
    res.json({ data: messages });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const postDmMessage = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const roomId = req.params.roomId as string;
    const { content } = req.body;
    const db = (await import('../../database/knex.js')).default;

    // ensure user is part of the room and room is active
    const member = await db('chat_members')
      .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
      .where({ 'chat_members.room_id': roomId, 'chat_members.user_id': currentUserId })
      .select('chat_members.*', 'chat_rooms.status as room_status')
      .first();

    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    if (member.room_status === 'ARCHIVED') {
      return res.status(403).json({ error: 'This chat room is archived and read-only' });
    }

    const message = await messageRepository.create({
      room_id: roomId,
      user_id: currentUserId,
      content,
    });

    // Attach user details for the real-time payload in the background
    userService
      .getUserBasicProfileCached(currentUserId)
      .then((senderUser) => {
        const socketPayload = {
          ...message,
          display_name: senderUser?.display_name,
          username: senderUser?.username,
          profile_photo_url: senderUser?.profile_photo_url,
        };
        io.to(`room_${roomId}`).emit('new_message', socketPayload);
      })
      .catch(() => {
        io.to(`room_${roomId}`).emit('new_message', message);
      });

    res.status(201).json(message);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
