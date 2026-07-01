import db from '../../database/knex.js';
import { UserEmergencyContact, AddEmergencyContactDTO, SafetyIncident } from './dating.types.js';

export const addEmergencyContact = async (
  userId: string,
  data: AddEmergencyContactDTO,
): Promise<UserEmergencyContact> => {
  const [contact] = await db('user_emergency_contacts')
    .insert({
      user_id: userId,
      name: data.name,
      phone: data.phone,
      relationship: data.relationship,
    })
    .returning('*');
  return contact;
};

export const listEmergencyContacts = async (userId: string): Promise<UserEmergencyContact[]> => {
  return db('user_emergency_contacts').where({ user_id: userId }).orderBy('created_at', 'asc');
};

export const deleteEmergencyContact = async (
  userId: string,
  contactId: string,
): Promise<number> => {
  return db('user_emergency_contacts').where({ id: contactId, user_id: userId }).del();
};

export const createSafetyIncident = async (data: {
  user_id: string;
  target_user_id?: string;
  challenge_id?: string;
  type: 'SOS' | 'FAKE_CHECKIN' | 'LOW_SAFETY' | 'REPORT';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  details?: any;
}): Promise<SafetyIncident> => {
  const [incident] = await db('safety_incidents')
    .insert({
      user_id: data.user_id,
      target_user_id: data.target_user_id || null,
      challenge_id: data.challenge_id || null,
      type: data.type,
      severity: data.severity,
      status: 'NEW',
      details: data.details ? JSON.stringify(data.details) : null,
    })
    .returning('*');
  return incident;
};

export const listSafetyIncidents = async (status?: string): Promise<SafetyIncident[]> => {
  const query = db('safety_incidents').orderBy('created_at', 'desc');
  if (status) {
    query.where({ status });
  }
  return query;
};

export const resolveSafetyIncident = async (
  incidentId: string,
  status: 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED',
): Promise<SafetyIncident | undefined> => {
  const [updated] = await db('safety_incidents')
    .where({ id: incidentId })
    .update({ status, updated_at: new Date() })
    .returning('*');
  return updated;
};

export const submitChallengeRating = async (data: {
  challenge_id: string;
  rater_id: string;
  ratee_id: string;
  safety_rating: number;
  trust_rating: number;
  comments?: string;
}) => {
  const [rating] = await db('challenge_ratings')
    .insert({
      challenge_id: data.challenge_id,
      rater_id: data.rater_id,
      ratee_id: data.ratee_id,
      safety_rating: data.safety_rating,
      trust_rating: data.trust_rating,
      comments: data.comments || null,
    })
    .onConflict(['challenge_id', 'rater_id'])
    .merge()
    .returning('*');
  return rating;
};

export const hasSubmittedRating = async (
  challengeId: string,
  raterId: string,
): Promise<boolean> => {
  const existing = await db('challenge_ratings')
    .where({ challenge_id: challengeId, rater_id: raterId })
    .first();
  return !!existing;
};
