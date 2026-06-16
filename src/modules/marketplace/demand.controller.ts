import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';
import { demandService } from './demand.service.js';
import { z } from 'zod';

const registerDemandSchema = z.object({
  category: z.string().min(1).max(50),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius_km: z.number().min(1).max(100).default(10),
  anonymous_session_id: z.string().optional(),
});

class DemandController {
  async registerDemand(req: Request, res: Response, next: NextFunction) {
    try {
      const data = registerDemandSchema.parse(req.body);
      const userId = (req as any).user?.id;

      await demandService.registerDemand({
        userId,
        anonymousSessionId: data.anonymous_session_id,
        category: data.category,
        lat: data.lat,
        lng: data.lng,
        radiusKm: data.radius_km,
      });

      res.status(StatusCodes.CREATED).json({ message: 'Demand registered successfully' });
    } catch (error) {
      next(error);
    }
  }

  async getDemandSignals(req: Request, res: Response, next: NextFunction) {
    try {
      // In a real app, verify admin role here
      // if ((req as any).user?.role !== 'ADMIN') throw new Error('Unauthorized');
      
      const signals = await demandService.getDemandSignals();
      res.status(StatusCodes.OK).json(signals);
    } catch (error) {
      next(error);
    }
  }
}

export const demandController = new DemandController();
