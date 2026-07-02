import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth.js';
import * as dmService from './dm.service.js';
import * as chatService from './chat.service.js';
import * as userService from '../user/user.service.js';
import * as messageRepository from '../activity/message.repository.js';
import * as datingChatService from '../dating/datingChat.service.js';
import db from '../../database/knex.js';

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

export const getUnifiedInbox = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const inbox = await chatService.getUnifiedInbox(req.user!.id);
    res.json({ data: inbox });
  } catch (error: any) {
    next(error);
  }
};

export const getDmMessages = async (req: AuthRequest, res: Response) => {
  try {
    const roomId = req.params.roomId as string;
    const currentUserId = req.user!.id;

    // ensure user is part of the room
    const member = await db('chat_members')
      .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
      .where({ 'chat_members.room_id': roomId, 'chat_members.user_id': currentUserId })
      .select('chat_members.*', 'chat_rooms.type as room_type')
      .first();
    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    if (member.room_type === 'DATING') {
      const messages = await datingChatService.getDatingMessages(roomId, currentUserId);
      return res.json({ data: messages });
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
    const { content, reply_to_id } = req.body;

    // ensure user is part of the room and room is active
    const member = await db('chat_members')
      .join('chat_rooms', 'chat_members.room_id', 'chat_rooms.id')
      .where({ 'chat_members.room_id': roomId, 'chat_members.user_id': currentUserId })
      .select('chat_members.*', 'chat_rooms.status as room_status', 'chat_rooms.type as room_type')
      .first();

    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    if (member.room_status === 'ARCHIVED') {
      return res.status(403).json({ error: 'This chat room is archived and read-only' });
    }

    if (member.room_type === 'DATING') {
      const message = await datingChatService.postDatingMessage(
        roomId,
        currentUserId,
        content,
        req.body.message_type || 'text',
        req.body.attachment_url,
      );
      return res.status(201).json({ message });
    }

    const message = await messageRepository.create({
      room_id: roomId,
      user_id: currentUserId,
      content,
      reply_to_id,
    });

    // Attach user details for the real-time payload in the background
    // Since message from repository already has joined fields, we can emit directly
    import('../../socket.js')
      .then((socketModule) => {
        socketModule.io.to(`room_${roomId}`).emit('new_message', message);
      })
      .catch((err) => console.error('DM Socket Error:', err));

    res.status(201).json({ message });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteDmMessage = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const roomId = req.params.roomId as string;
    const messageId = req.params.messageId as string;

    // ensure user is part of the room
    const member = await db('chat_members')
      .where({ room_id: roomId, user_id: currentUserId })
      .first();

    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    const message = await messageRepository.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (message.user_id !== currentUserId) {
      return res.status(403).json({ error: 'Unauthorized: Only the author can delete this message.' });
    }

    const messageAgeInMinutes = (Date.now() - new Date(message.created_at).getTime()) / (1000 * 60);
    if (messageAgeInMinutes > 15) {
      return res.status(403).json({ error: 'Messages can only be deleted within 15 minutes of sending.' });
    }

    await messageRepository.softDelete(messageId);
    
    // Notify room that message was deleted
    const socketModule = await import('../../socket.js');
    socketModule.io.to(`room_${roomId}`).emit('message_deleted', messageId);

    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const editDmMessage = async (req: AuthRequest, res: Response) => {
  try {
    const currentUserId = req.user!.id;
    const roomId = req.params.roomId as string;
    const messageId = req.params.messageId as string;
    const { content } = req.body;

    if (!content || !content.trim()) {
      return res.status(400).json({ error: 'Message content is required.' });
    }

    // ensure user is part of the room
    const member = await db('chat_members')
      .where({ room_id: roomId, user_id: currentUserId })
      .first();

    if (!member) {
      return res.status(403).json({ error: 'Not a member of this chat room' });
    }

    const message = await messageRepository.findById(messageId);
    if (!message) {
      return res.status(404).json({ error: 'Message not found' });
    }

    if (message.user_id !== currentUserId) {
      return res.status(403).json({ error: 'Unauthorized: Only the author can edit this message.' });
    }

    if (message.deleted_at) {
      return res.status(403).json({ error: 'Cannot edit a deleted message.' });
    }

    const messageAgeInMinutes = (Date.now() - new Date(message.created_at).getTime()) / (1000 * 60);
    if (messageAgeInMinutes > 15) {
      return res.status(403).json({ error: 'Messages can only be edited within 15 minutes of sending.' });
    }

    const updatedMessage = await messageRepository.update(messageId, content);
    
    // Notify room that message was edited
    const socketModule = await import('../../socket.js');
    socketModule.io.to(`room_${roomId}`).emit('message_edited', {
      id: messageId,
      content: updatedMessage.content,
      updated_at: updatedMessage.updated_at
    });

    res.status(204).send();
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};
