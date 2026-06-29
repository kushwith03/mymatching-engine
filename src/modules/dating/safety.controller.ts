import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import * as safetyService from './safety.service.js';
import {
  addEmergencyContactSchema,
  triggerSosSchema,
  submitChallengeRatingSchema,
  cancelChallengeSchema,
} from './dating.validation.js';

export const addEmergencyContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const validated = addEmergencyContactSchema.parse(req.body);
    const contact = await safetyService.addEmergencyContact(userId, validated);
    res.status(StatusCodes.CREATED).json({ contact });
  } catch (error: any) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
  }
};

export const listEmergencyContacts = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const contacts = await safetyService.listEmergencyContacts(userId);
    res.status(StatusCodes.OK).json({ contacts });
  } catch (error: any) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: error.message });
  }
};

export const deleteEmergencyContact = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const contactId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    await safetyService.deleteEmergencyContact(userId, contactId);
    res.status(StatusCodes.OK).json({ message: 'Emergency contact removed' });
  } catch (error: any) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
  }
};

export const triggerSos = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const validated = triggerSosSchema.parse(req.body);
    const result = await safetyService.triggerSos(userId, validated);
    res.status(StatusCodes.OK).json(result);
  } catch (error: any) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
  }
};

export const submitChallengeRating = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const challengeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const validated = submitChallengeRatingSchema.parse(req.body);
    const rating = await safetyService.submitChallengeRating(challengeId, userId, validated);
    res.status(StatusCodes.OK).json({ rating });
  } catch (error: any) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
  }
};

export const cancelChallenge = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const challengeId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const validated = cancelChallengeSchema.parse(req.body);
    const result = await safetyService.cancelChallenge(userId, challengeId, validated);
    res.status(StatusCodes.OK).json(result);
  } catch (error: any) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
  }
};

export const listIncidents = async (req: Request, res: Response): Promise<void> => {
  try {
    const status = req.query.status as string | undefined;
    const incidents = await safetyService.listIncidents(status);
    res.status(StatusCodes.OK).json({ incidents });
  } catch (error: any) {
    res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({ error: error.message });
  }
};

export const resolveIncident = async (req: Request, res: Response): Promise<void> => {
  try {
    const incidentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const { status } = req.body;
    if (!['UNDER_REVIEW', 'RESOLVED', 'DISMISSED'].includes(status)) {
      res.status(StatusCodes.BAD_REQUEST).json({ error: 'Invalid status' });
      return;
    }
    const incident = await safetyService.resolveIncident(incidentId, status);
    res.status(StatusCodes.OK).json({ incident });
  } catch (error: any) {
    res.status(StatusCodes.BAD_REQUEST).json({ error: error.message });
  }
};

