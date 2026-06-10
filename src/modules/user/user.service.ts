import db from '../../database/knex.js';

export interface User {
  id: string;
  phone_number: string;
  display_name: string | null;
  profile_photo_url: string | null;
  city: string | null;
  reliability_score: number | null;
  completed_activities_count: number;
  host_rating: number | null;
  participant_rating: number | null;
  no_show_count: number;
  late_cancel_count: number;
  created_at: Date;
  updated_at: Date;
}

export const findByPhoneNumber = async (phoneNumber: string): Promise<User | null> => {
  const user = await db('users').where({ phone_number: phoneNumber }).whereNull('deleted_at').first();
  return user || null;
};

export const findById = async (id: string): Promise<User | null> => {
  const user = await db('users').where({ id }).whereNull('deleted_at').first();
  return user || null;
};

export const create = async (phoneNumber: string): Promise<User> => {
  const [user] = await db('users')
    .insert({ phone_number: phoneNumber })
    .returning('*');
  return user;
};
