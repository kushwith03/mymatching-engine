import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { AuthRequest } from '../../middleware/auth.js';
import * as feedbackService from './feedback.service.js';
import { createFeedbackSchema } from './feedback.validation.js';

export const submitFeedback = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const validatedData = createFeedbackSchema.parse(req.body);
    const userId = req.user!.id;

    const feedback = await feedbackService.submitFeedback(userId, validatedData);

    res.status(StatusCodes.CREATED).json({
      success: true,
      message: 'Thank you for your feedback.',
      feedback: {
        id: feedback.id,
        category: feedback.category,
        status: feedback.status,
      },
    });
  } catch (error) {
    next(error);
  }
};
