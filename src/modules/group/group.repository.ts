import db from '../../database/knex.js';
import { Group, GroupMembership } from './group.types.js';
import type { Knex } from 'knex';

export const create = async (data: Partial<Group>, trx?: Knex.Transaction): Promise<Group> => {
  const query = (trx || db)('groups');
  const [group] = await query.insert(data).returning('*');
  return group;
};

export const findById = async (id: string, trx?: Knex.Transaction): Promise<Group | null> => {
  const query = (trx || db)('groups');
  return await query.where({ id }).whereNull('deleted_at').first();
};

export const list = async (
  queryParam?: string,
  limit = 50,
  trx?: Knex.Transaction,
): Promise<Group[]> => {
  let query = (trx || db)('groups').whereNull('deleted_at');

  if (queryParam) {
    const term = `%${queryParam.toLowerCase()}%`;
    query = query.where((builder) => {
      builder
        .whereRaw('LOWER(name) LIKE ?', [term])
        .orWhereRaw('LOWER(description) LIKE ?', [term]);
    });
  }

  return await query.orderBy('created_at', 'desc').limit(limit);
};

export const update = async (
  id: string,
  data: Partial<Group>,
  trx?: Knex.Transaction,
): Promise<Group> => {
  const query = (trx || db)('groups');
  const [updated] = await query
    .where({ id })
    .update({ ...data, updated_at: new Date() })
    .returning('*');
  return updated;
};

export const softDelete = async (id: string, trx?: Knex.Transaction): Promise<void> => {
  const query = (trx || db)('groups');
  await query.where({ id }).update({ deleted_at: new Date() });
};

export const addMember = async (
  groupId: string,
  userId: string,
  role: string,
  trx?: Knex.Transaction,
): Promise<GroupMembership> => {
  const query = (trx || db)('group_memberships');
  const [membership] = await query
    .insert({ group_id: groupId, user_id: userId, role })
    .returning('*');
  return membership;
};

export const removeMember = async (
  groupId: string,
  userId: string,
  trx?: Knex.Transaction,
): Promise<void> => {
  const query = (trx || db)('group_memberships');
  await query.where({ group_id: groupId, user_id: userId }).del();
};

export const getMembership = async (
  groupId: string,
  userId: string,
  trx?: Knex.Transaction,
): Promise<GroupMembership | null> => {
  const query = (trx || db)('group_memberships');
  return await query.where({ group_id: groupId, user_id: userId }).first();
};

export const updateMemberRole = async (
  groupId: string,
  userId: string,
  role: string,
  trx?: Knex.Transaction,
): Promise<void> => {
  const query = (trx || db)('group_memberships');
  await query.where({ group_id: groupId, user_id: userId }).update({ role });
};

export const listMembers = async (groupId: string, trx?: Knex.Transaction) => {
  const query = (trx || db)('group_memberships');
  return await query
    .join('users', 'group_memberships.user_id', 'users.id')
    .select(
      'group_memberships.role',
      'group_memberships.joined_at',
      'users.id as user_id',
      'users.display_name',
      'users.username',
      'users.profile_photo_url',
      'users.reliability_score',
    )
    .where({ 'group_memberships.group_id': groupId })
    .orderBy('group_memberships.joined_at', 'asc');
};

export const listUserGroups = async (userId: string, trx?: Knex.Transaction) => {
  const query = (trx || db)('group_memberships');
  return await query
    .join('groups', 'group_memberships.group_id', 'groups.id')
    .select('groups.*', 'group_memberships.role as user_role')
    .where({ 'group_memberships.user_id': userId })
    .whereNull('groups.deleted_at')
    .orderBy('group_memberships.joined_at', 'desc');
};
