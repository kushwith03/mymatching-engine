import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as clubService from './club.service.js';
import * as clubQueryService from './club.query.service.js';
import { createClubSchema, createClubFeedPostSchema } from './club.validation.js';
import { CreateClubPayload, CreateClubFeedPostPayload } from './club.types.js';

export const createClub = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const data = createClubSchema.parse(req.body) as CreateClubPayload;
  const club = await clubService.createClub(userId, data);
  res.status(StatusCodes.CREATED).json({ club });
};

export const listClubs = async (req: Request, res: Response) => {
  const category = req.query.category as unknown as string;
  const city = req.query.city as unknown as string;
  const query = req.query.query as unknown as string;
  const limit = parseInt(req.query.limit as unknown as string) || 20;
  const offset = parseInt(req.query.offset as unknown as string) || 0;

  if (!category && !city && !query && req.user) {
    const clubs = await clubQueryService.getRecommendedClubs(req.user.id, limit);
    return res.status(StatusCodes.OK).json({ clubs, total: clubs.length });
  }

  const result = await clubQueryService.listClubs({ category, city, query }, limit, offset);
  res.status(StatusCodes.OK).json(result);
};

export const getClub = async (req: Request, res: Response) => {
  const idOrSlug = req.params.idOrSlug as string;
  
  const club = await clubQueryService.getClubByIdOrSlug(idOrSlug);

  if (!club) {
    return res.status(StatusCodes.NOT_FOUND).json({ error: 'Club not found' });
  }

  res.status(StatusCodes.OK).json({ club });
};

export const joinClub = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const id = req.params.id as string;
  const member = await clubService.joinClub(userId, id);
  res.status(StatusCodes.OK).json({ member });
};

export const approveMember = async (req: Request, res: Response) => {
  const adminId = req.user!.id;
  const id = req.params.id as string;
  const userId = req.params.userId as string;
  const member = await clubService.approveMember(adminId, id, userId);
  res.status(StatusCodes.OK).json({ member });
};

export const listMembers = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const members = await clubQueryService.listMembers(id);
  res.status(StatusCodes.OK).json({ members });
};

export const getFeed = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const limit = parseInt(req.query.limit as unknown as string) || 20;
  const offset = parseInt(req.query.offset as unknown as string) || 0;

  try {
    const posts = await clubQueryService.getFeedPosts(id, req.user?.id, limit, offset);
    res.status(StatusCodes.OK).json({ posts });
  } catch (error: any) {
    if (error.message === 'Club not found') {
      return res.status(StatusCodes.NOT_FOUND).json({ error: 'Club not found' });
    }
    if (error.message.includes('Private club feed')) {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Private club feed.' });
    }
    throw error;
  }
};

export const createPost = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const id = req.params.id as string;
  const data = createClubFeedPostSchema.parse(req.body) as CreateClubFeedPostPayload;
  const post = await clubService.createPost(userId, id, data);
  res.status(StatusCodes.CREATED).json({ post });
};

export const getActivities = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const activities = await clubQueryService.getClubActivities(id);
  res.status(StatusCodes.OK).json({ activities });
};

export const getMyClubs = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const clubs = await clubQueryService.getUserClubs(userId);
  res.status(StatusCodes.OK).json({ clubs });
};
