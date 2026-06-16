import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import * as dmService from './dm.service.js';
import * as messageRepository from '../activity/message.repository.js';

export const getOrCreateDm = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const { targetUserId } = req.body;

    if (!targetUserId) {
      return res.status(400).json({ error: 'targetUserId is required' });
    }

    const roomId = await dmService.getOrCreateDmRoom(currentUserId, targetUserId);
    res.json({ roomId });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const listDms = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const dms = await dmService.listDms(currentUserId);
    res.json({ data: dms });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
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

    // ensure user is part of the room
    const member = await db('chat_members')
      .where({ room_id: roomId, user_id: currentUserId })
      .first();
    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    const message = await messageRepository.create({
      room_id: roomId,
      user_id: currentUserId,
      content,
    });

    // Broadcast using Socket.io
    const { io } = await import('../../server.js');
    io.to(`room_${roomId}`).emit('new_message', message);

    res.status(201).json(message);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
