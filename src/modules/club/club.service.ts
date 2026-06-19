import * as clubRepo from './club.repository.js';
import { CreateClubPayload, UpdateClubPayload, CreateClubFeedPostPayload, Club, ClubMember } from './club.types.js';
import db from '../../database/knex.js';
import slugify from 'slugify';
import { v4 as uuidv4 } from 'uuid';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';

const syncChatMembership = async (trx: any, clubId: string, userId: string, role: string) => {
  const room = await trx('chat_rooms').where({ type: 'CLUB', reference_id: clubId }).first();
  if (room) {
    await trx('chat_members').insert({
      room_id: room.id,
      user_id: userId,
      role: role === 'OWNER' ? 'OWNER' : 'MEMBER',
    }).onConflict(['room_id', 'user_id']).ignore();
  }
};

export const createClub = async (userId: string, data: CreateClubPayload): Promise<Club> => {
  const baseSlug = slugify(data.name, { lower: true, strict: true });
  let slug = baseSlug;
  let counter = 1;

  // Ensure unique slug
  while (await clubRepo.findClubBySlug(slug)) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  // Use a transaction to create club, add owner member, and create chat room
  const club = await db.transaction(async (trx) => {
    const clubId = uuidv4();
    
    const [newClub] = await trx('clubs').insert({
      id: clubId,
      name: data.name,
      slug,
      description: data.description,
      category: data.category,
      city: data.city,
      cover_image_url: data.cover_image_url || null,
      logo_url: data.logo_url || null,
      is_private: data.is_private || false,
      rules: data.rules || null,
      owner_id: userId,
    }).returning('*');

    await trx('club_members').insert({
      club_id: clubId,
      user_id: userId,
      role: 'OWNER',
      status: 'APPROVED',
    });

    // Create the persistent generic chat room for the club
    const [room] = await trx('chat_rooms').insert({
      type: 'CLUB',
      reference_id: clubId,
    }).returning('*');

    // Add owner to chat room
    await syncChatMembership(trx, clubId, userId, 'OWNER');

    return newClub;
  });

  return club;
};

export const joinClub = async (userId: string, clubId: string) => {
  const club = await clubRepo.findClubById(clubId);
  if (!club) throw new Error('Club not found');

  const existingMember = await clubRepo.getMember(clubId, userId);
  if (existingMember) {
    if (['BANNED', 'REJECTED'].includes(existingMember.status)) {
      throw new Error(`You cannot join this club. Status: ${existingMember.status}`);
    }
    // If already pending or approved, just return it
    if (['PENDING', 'APPROVED'].includes(existingMember.status)) {
      return existingMember;
    }
  }

  const status = club.is_private ? 'PENDING' : 'APPROVED';

  const member = await db.transaction(async (trx) => {
    const [newMember] = await trx('club_members')
      .insert({
        club_id: clubId,
        user_id: userId,
        role: 'MEMBER',
        status,
      })
      .returning('*');

    if (status === 'APPROVED') {
      await syncChatMembership(trx, clubId, userId, 'MEMBER');
    }

    return newMember;
  });

  if (status === 'PENDING') {
    if (club.owner_id) {
      await notificationService.createNotification({
        recipient_id: club.owner_id,
        actor_id: userId,
        type: NotificationType.CLUB_JOIN_REQUEST,
        title: 'New Club Join Request',
        body: `Someone wants to join ${club.name}`,
        metadata: { club_id: clubId },
      });
    }
  }

  return member;
};

export const approveMember = async (adminId: string, clubId: string, targetUserId: string) => {
  const adminMember = await clubRepo.getMember(clubId, adminId);
  if (!adminMember || !['OWNER', 'ADMIN'].includes(adminMember.role)) {
    throw new Error('Unauthorized');
  }

  const member = await db.transaction(async (trx) => {
    const [updated] = await trx('club_members')
      .where({ club_id: clubId, user_id: targetUserId })
      .update({ status: 'APPROVED' })
      .returning('*');

    if (updated) {
      await syncChatMembership(trx, clubId, targetUserId, 'MEMBER');
    }
    return updated;
  });

  const club = await clubRepo.findClubById(clubId);
  if (club) {
    await notificationService.createNotification({
      recipient_id: targetUserId,
      type: NotificationType.CLUB_JOIN_APPROVED,
      title: 'Club Request Approved!',
      body: `Your request to join ${club.name} was approved.`,
      metadata: { club_id: clubId },
    });
  }

  return member;
};

export const createPost = async (userId: string, clubId: string, payload: CreateClubFeedPostPayload) => {
  const member = await clubRepo.getMember(clubId, userId);
  if (!member || member.status !== 'APPROVED') {
    throw new Error('Only approved members can post.');
  }

  if (payload.is_announcement && !['OWNER', 'ADMIN'].includes(member.role)) {
    throw new Error('Only admins can post announcements.');
  }

  const post = await clubRepo.createFeedPost({
    club_id: clubId,
    author_id: userId,
    content: payload.content,
    image_url: payload.image_url || null,
    is_announcement: payload.is_announcement || false,
  });

  if (post.is_announcement) {
    const club = await clubRepo.findClubById(clubId);
    
    // Fire and forget to prevent O(N) blocking
    setImmediate(async () => {
      try {
        const members = await db('club_members')
          .where({ club_id: clubId, status: 'APPROVED' })
          .whereNot('user_id', userId)
          .select('user_id');

        const notifications = members.map((m) => ({
          recipient_id: m.user_id,
          actor_id: userId,
          type: NotificationType.CLUB_ANNOUNCEMENT,
          title: `Announcement in ${club?.name}`,
          body: payload.content.substring(0, 100) + (payload.content.length > 100 ? '...' : ''),
          metadata: JSON.stringify({ club_id: clubId, post_id: post.id }),
        }));

        const chunkSize = 1000;
        for (let i = 0; i < notifications.length; i += chunkSize) {
          const chunk = notifications.slice(i, i + chunkSize);
          await db('notifications').insert(chunk);
        }
      } catch (err) {
        console.error('Failed to dispatch club announcement notifications', err);
      }
    });
  }

  return post;
};
