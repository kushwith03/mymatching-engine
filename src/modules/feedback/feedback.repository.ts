import db from '../../database/knex.js';
import { Feedback, CreateFeedbackDTO } from './feedback.types.js';

export const create = async (userId: string, data: CreateFeedbackDTO): Promise<Feedback> => {
  const [feedback] = await db('feedback')
    .insert({
      user_id: userId,
      category: data.category,
      message: data.message,
      context: JSON.stringify(data.context),
    })
    .returning('*');

  return feedback;
};

export const findById = async (id: string): Promise<Feedback | null> => {
  return db('feedback').where({ id }).first();
};
