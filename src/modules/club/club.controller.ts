import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as clubService from './club.service.js';
import * as clubRepo from './club.repository.js';
import * as clubQueryService from './club.query.service.js';
import { createClubSchema, createClubFeedPostSchema } from './club.validation.js';

export const createClub = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const data = createClubSchema.parse(req.body);
  const club = await clubService.createClub(userId, data as any);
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

  const result = await clubRepo.listClubs({ category, city, query }, limit, offset);
  res.status(StatusCodes.OK).json(result);
};

export const getClub = async (req: Request, res: Response) => {
  const idOrSlug = req.params.idOrSlug as string;
  
  // Try finding by UUID first, fallback to slug
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  let club;
  if (uuidRegex.test(idOrSlug)) {
    club = await clubRepo.findClubById(idOrSlug);
  } else {
    club = await clubRepo.findClubBySlug(idOrSlug);
  }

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
  let members = await clubRepo.listMembers(id);

  const userId = req.user?.id;
  let isAdmin = false;
  if (userId) {
    const currentMember = await clubRepo.getMember(id, userId);
    if (currentMember && ['OWNER', 'ADMIN'].includes(currentMember.role)) {
      isAdmin = true;
    }
  }

  // Strictly filter out non-APPROVED members if the requester is not a club admin
  if (!isAdmin) {
    members = members.filter(m => m.status === 'APPROVED');
  }

  res.status(StatusCodes.OK).json({ members });
};

export const getFeed = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const limit = parseInt(req.query.limit as unknown as string) || 20;
  const offset = parseInt(req.query.offset as unknown as string) || 0;

  const club = await clubRepo.findClubById(id);
  if (!club) {
    return res.status(StatusCodes.NOT_FOUND).json({ error: 'Club not found' });
  }

  if (club.is_private) {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Private club feed.' });
    }
    const member = await clubRepo.getMember(id, userId);
    if (!member || member.status !== 'APPROVED') {
      return res.status(StatusCodes.FORBIDDEN).json({ error: 'Private club feed.' });
    }
  }

  const posts = await clubRepo.getFeedPosts(id, limit, offset);
  res.status(StatusCodes.OK).json({ posts });
};

export const createPost = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const id = req.params.id as string;
  const data = createClubFeedPostSchema.parse(req.body);
  const post = await clubService.createPost(userId, id, data as any);
  res.status(StatusCodes.CREATED).json({ post });
};

export const getActivities = async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const activities = await clubRepo.getClubActivities(id);
  res.status(StatusCodes.OK).json({ activities });
};

export const getMyClubs = async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const clubs = await clubRepo.getUserClubs(userId);
  res.status(StatusCodes.OK).json({ clubs });
};
