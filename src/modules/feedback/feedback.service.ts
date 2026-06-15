import * as feedbackRepository from './feedback.repository.js';
import { CreateFeedbackDTO, Feedback } from './feedback.types.js';

export const submitFeedback = async (
  userId: string,
  data: CreateFeedbackDTO,
): Promise<Feedback> => {
  return feedbackRepository.create(userId, data);
};
