import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as groupService from './group.service.js';
import { AuthRequest } from '../../middleware/auth.js';
import { createGroupSchema, updateGroupSchema, groupRoleSchema } from './group.validation.js';

export const createGroup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = createGroupSchema.parse(req.body);
    const group = await groupService.createGroup(req.user!.id, validated);
    res.status(StatusCodes.CREATED).json({ group });
  } catch (error) {
    next(error);
  }
};

export const joinGroup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const membership = await groupService.joinGroup(req.user!.id, req.params.id as string);
    res.status(StatusCodes.OK).json({ membership });
  } catch (error) {
    next(error);
  }
};

export const leaveGroup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await groupService.leaveGroup(req.user!.id, req.params.id as string);
    res.status(StatusCodes.OK).json({ message: 'Successfully left group' });
  } catch (error) {
    next(error);
  }
};

export const kickMember = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await groupService.kickMember(
      req.user!.id,
      req.params.id as string,
      req.params.userId as string,
    );
    res.status(StatusCodes.OK).json({ message: 'Member kicked successfully' });
  } catch (error) {
    next(error);
  }
};

export const updateGroup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validated = updateGroupSchema.parse(req.body);
    const group = await groupService.updateGroup(req.params.id as string, req.user!.id, validated);
    res.status(StatusCodes.OK).json({ group });
  } catch (error) {
    next(error);
  }
};

export const deleteGroup = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    await groupService.deleteGroup(req.params.id as string, req.user!.id);
    res.status(StatusCodes.OK).json({ message: 'Group deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const listGroups = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const query = req.query.query as string;
    const groups = await groupService.listGroups(query);
    res.status(StatusCodes.OK).json({ groups });
  } catch (error) {
    next(error);
  }
};

export const getGroupDetails = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.id;
    const details = await groupService.getGroupDetails(req.params.id as string, userId);
    res.status(StatusCodes.OK).json(details);
  } catch (error) {
    next(error);
  }
};

export const updateMemberRole = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { role } = groupRoleSchema.parse(req.body);
    if (role === 'OWNER') {
      return res
        .status(StatusCodes.BAD_REQUEST)
        .json({ error: 'Cannot update role to OWNER. Transfer ownership instead.' });
    }
    await groupService.updateMemberRole(
      req.user!.id,
      req.params.id as string,
      req.params.userId as string,
      role,
    );
    res.status(StatusCodes.OK).json({ message: 'Member role updated successfully' });
  } catch (error) {
    next(error);
  }
};

import { postMessageSchema } from '../activity/activity.validation.js';

export const listUserGroups = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const groups = await groupService.listUserGroups(req.user!.id);
    res.status(StatusCodes.OK).json({ groups });
  } catch (error) {
    next(error);
  }
};

export const listMessages = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const messages = await groupService.listMessages(req.params.id as string, req.user!.id);
    res.status(StatusCodes.OK).json({ messages });
  } catch (error) {
    next(error);
  }
};

export const postMessage = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { content } = postMessageSchema.parse(req.body);
    const message = await groupService.postMessage(req.params.id as string, req.user!.id, content);
    res.status(StatusCodes.CREATED).json({ message });
  } catch (error) {
    next(error);
  }
};
