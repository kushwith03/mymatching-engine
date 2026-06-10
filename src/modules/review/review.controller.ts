import { Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as reviewService from './review.service.js';
import { AuthRequest } from '../../middleware/auth.js';

export const postReview = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const review = await reviewService.createReview({
      activity_id: req.params.id as string,
      reviewer_id: req.user!.id,
      reviewee_id: req.body.revieweeId,
      rating: req.body.rating,
      comment: req.body.comment,
    });
    res.status(StatusCodes.CREATED).json({ review });
  } catch (error) {
    next(error);
  }
};

export const getUserReviews = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const reviews = await reviewService.getByReviewee(req.params.id as string);
    res.status(StatusCodes.OK).json({ reviews });
  } catch (error) {
    next(error);
  }
};

export const getPendingReviews = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const pending = await reviewService.getPendingReviews(req.user!.id);
    res.status(StatusCodes.OK).json(pending);
  } catch (error) {
    next(error);
  }
};
