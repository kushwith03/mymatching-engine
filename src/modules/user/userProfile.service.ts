import { User, update, findById } from './user.service.js';
import { UpdateUniversalProfileDTO, UpdateIntentsDTO } from './user.types.js';

export const updateUniversalProfile = async (
  userId: string,
  data: UpdateUniversalProfileDTO
): Promise<User | null> => {
  return update(userId, data as Partial<User>);
};

export const toggleIntents = async (
  userId: string,
  data: UpdateIntentsDTO
): Promise<User | null> => {
  const existing = await findById(userId);
  if (!existing) return null;

  const updates: Partial<User> = {};
  if (data.active_intents !== undefined) {
    updates.active_intents = data.active_intents;
  }
  if (data.connection_preferences !== undefined) {
    updates.connection_preferences = {
      ...(existing.connection_preferences || {}),
      ...data.connection_preferences
    };
  }
  return update(userId, updates);
};
