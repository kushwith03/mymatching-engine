import db from '../../database/knex.js';
import * as groupRepository from './group.repository.js';
import * as messageRepository from '../activity/message.repository.js';
import { Group, GroupMembership, CreateGroupDTO, UpdateGroupDTO } from './group.types.js';

export const createGroup = async (ownerId: string, data: CreateGroupDTO): Promise<Group> => {
  return await db.transaction(async (trx) => {
    const group = await groupRepository.create(
      {
        name: data.name,
        description: data.description || null,
        avatar_url: data.avatar_url || null,
        owner_id: ownerId,
        is_private: data.is_private || false,
      },
      trx,
    );

    // Add owner to group memberships
    await groupRepository.addMember(group.id, ownerId, 'OWNER', trx);

    // Create polymorphic group chat room
    const roomId = await messageRepository.getOrCreateRoom('GROUP', group.id);

    // Add owner to chat members
    await trx('chat_members').insert({
      room_id: roomId,
      user_id: ownerId,
      role: 'OWNER',
    });

    return group;
  });
};

export const joinGroup = async (userId: string, groupId: string): Promise<GroupMembership> => {
  return await db.transaction(async (trx) => {
    const group = await groupRepository.findById(groupId, trx);
    if (!group) throw new Error('GROUP_NOT_FOUND');
    if (group.is_private) throw new Error('GROUP_IS_PRIVATE');

    const existing = await groupRepository.getMembership(groupId, userId, trx);
    if (existing) throw new Error('ALREADY_A_MEMBER');

    const membership = await groupRepository.addMember(groupId, userId, 'MEMBER', trx);

    // Add to chat room members
    const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);
    await trx('chat_members')
      .insert({
        room_id: roomId,
        user_id: userId,
        role: 'MEMBER',
      })
      .onConflict(['room_id', 'user_id'])
      .ignore();

    return membership;
  });
};

export const leaveGroup = async (userId: string, groupId: string): Promise<void> => {
  await db.transaction(async (trx) => {
    const membership = await groupRepository.getMembership(groupId, userId, trx);
    if (!membership) throw new Error('NOT_A_MEMBER');
    if (membership.role === 'OWNER') throw new Error('OWNER_CANNOT_LEAVE');

    await groupRepository.removeMember(groupId, userId, trx);

    // Remove from chat room members
    const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);
    await trx('chat_members').where({ room_id: roomId, user_id: userId }).del();
  });
};

export const kickMember = async (
  adminId: string,
  groupId: string,
  targetUserId: string,
): Promise<void> => {
  await db.transaction(async (trx) => {
    const adminMembership = await groupRepository.getMembership(groupId, adminId, trx);
    if (
      !adminMembership ||
      (adminMembership.role !== 'OWNER' && adminMembership.role !== 'ADMIN')
    ) {
      throw new Error('UNAUTHORIZED_KICK');
    }

    const targetMembership = await groupRepository.getMembership(groupId, targetUserId, trx);
    if (!targetMembership) throw new Error('TARGET_NOT_A_MEMBER');
    if (targetMembership.role === 'OWNER') throw new Error('CANNOT_KICK_OWNER');

    await groupRepository.removeMember(groupId, targetUserId, trx);

    // Remove from chat room members
    const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);
    await trx('chat_members').where({ room_id: roomId, user_id: targetUserId }).del();
  });
};

export const updateGroup = async (
  groupId: string,
  userId: string,
  data: UpdateGroupDTO,
): Promise<Group> => {
  const membership = await groupRepository.getMembership(groupId, userId);
  if (!membership || (membership.role !== 'OWNER' && membership.role !== 'ADMIN')) {
    throw new Error('UNAUTHORIZED_UPDATE');
  }

  return await groupRepository.update(groupId, data);
};

export const deleteGroup = async (groupId: string, userId: string): Promise<void> => {
  await db.transaction(async (trx) => {
    const group = await groupRepository.findById(groupId, trx);
    if (!group) throw new Error('GROUP_NOT_FOUND');
    if (group.owner_id !== userId) throw new Error('UNAUTHORIZED_DELETE');

    await groupRepository.softDelete(groupId, trx);

    // Remove all memberships
    await trx('group_memberships').where({ group_id: groupId }).del();

    // Clean up chat room
    const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);
    await trx('chat_members').where({ room_id: roomId }).del();
    await trx('chat_rooms').where({ id: roomId }).del();
  });
};

export const listGroups = async (queryParam?: string): Promise<Group[]> => {
  return await groupRepository.list(queryParam);
};

export const listUserGroups = async (userId: string) => {
  return await groupRepository.listUserGroups(userId);
};

export const getGroupDetails = async (groupId: string, userId?: string) => {
  const group = await groupRepository.findById(groupId);
  if (!group) throw new Error('GROUP_NOT_FOUND');

  const members = await groupRepository.listMembers(groupId);

  let userMembership = null;
  if (userId) {
    userMembership = await groupRepository.getMembership(groupId, userId);
  }

  // Fetch group chat room details for frontend link
  const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);

  return {
    group,
    members,
    userMembership,
    chatRoomId: roomId,
  };
};

export const updateMemberRole = async (
  adminId: string,
  groupId: string,
  targetUserId: string,
  role: 'ADMIN' | 'MEMBER',
): Promise<void> => {
  await db.transaction(async (trx) => {
    const adminMembership = await groupRepository.getMembership(groupId, adminId, trx);
    if (!adminMembership || adminMembership.role !== 'OWNER') {
      throw new Error('UNAUTHORIZED_ROLE_CHANGE');
    }

    const targetMembership = await groupRepository.getMembership(groupId, targetUserId, trx);
    if (!targetMembership) throw new Error('TARGET_NOT_A_MEMBER');
    if (targetMembership.role === 'OWNER') throw new Error('CANNOT_CHANGE_OWNER_ROLE');

    await groupRepository.updateMemberRole(groupId, targetUserId, role, trx);
  });
};

export const listMessages = async (groupId: string, userId: string) => {
  const membership = await groupRepository.getMembership(groupId, userId);
  if (!membership) throw new Error('NOT_A_MEMBER');

  const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);
  return await messageRepository.listByRoom(roomId);
};

export const postMessage = async (groupId: string, userId: string, content: string) => {
  if (content.length < 3 || content.length > 500) {
    throw new Error('Message must be between 3 and 500 characters.');
  }

  const membership = await groupRepository.getMembership(groupId, userId);
  if (!membership) throw new Error('NOT_A_MEMBER');

  const roomId = await messageRepository.getOrCreateRoom('GROUP', groupId);
  return await messageRepository.create({
    room_id: roomId,
    user_id: userId,
    content: content.trim(),
  });
};
