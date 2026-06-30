import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as messageService from './message.service.js';

import { postMessageSchema } from './activity.validation.js';

export const listMessages = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { messages, roomId } = await messageService.listMessages(
      req.params.id as string,
      req.user!.id,
    );
    res.status(StatusCodes.OK).json({ messages, roomId });
  } catch (error) {
    next(error);
  }
};

export const postMessage = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { content, reply_to_id } = postMessageSchema.parse(req.body);
    const message = await messageService.postMessage(
      req.params.id as string,
      req.user!.id,
      content,
      reply_to_id,
    );
    res.status(StatusCodes.CREATED).json({ message });
  } catch (error) {
    next(error);
  }
};

export const editMessage = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { content } = postMessageSchema.parse(req.body);
    const message = await messageService.editMessage(
      req.params.msgId as string,
      req.user!.id,
      content,
    );
    res.status(StatusCodes.OK).json({ message });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await messageService.deleteMessage(req.params.msgId as string, req.user!.id);
    res.status(StatusCodes.NO_CONTENT).send();
  } catch (error) {
    next(error);
  }
};

export const togglePin = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { is_pinned } = req.body;
    await messageService.togglePin(req.params.msgId as string, req.user!.id, is_pinned);
    res.status(StatusCodes.OK).json({ status: 'OK' });
  } catch (error) {
    next(error);
  }
};
