import { Router } from 'express';
import * as reviewController from './review.controller.js';
import { authMiddleware } from '../../middleware/auth.js';

const router = Router();

// Nested under /activities/:id/reviews
export const activityReviewRoutes = Router({ mergeParams: true });
activityReviewRoutes.post('/', authMiddleware, reviewController.postReview);

// User reviews
const userRouter = Router();
userRouter.get('/:id/reviews', authMiddleware, reviewController.getUserReviews);

// Pending reviews
const reviewRouter = Router();
reviewRouter.get('/pending', authMiddleware, reviewController.getPendingReviews);

export { userRouter, reviewRouter };
