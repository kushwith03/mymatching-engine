import { Router } from 'express';
import { authMiddleware } from '../../middleware/auth.js';
import * as datingController from './dating.controller.js';
import * as safetyController from './safety.controller.js';

const router = Router();

// All dating routes require authentication
router.use(authMiddleware);

// Profile management
router.get('/profile', datingController.getProfile);
router.post('/profile', datingController.createProfile);
router.put('/profile', datingController.updateProfile);

// Candidate discovery & swiping
router.get('/discovery', datingController.discoverCandidates);
router.post('/swipe', datingController.swipe);

// Mutual matches list
router.get('/matches', datingController.getMatches);

// Chat & messaging routes
router.post('/matches/:matchId/chat', datingController.initChatRoom);
router.get('/chat/rooms', datingController.listChatRooms);
router.get('/chat/rooms/:roomId/messages', datingController.getMessages);
router.post('/chat/rooms/:roomId/messages', datingController.sendMessage);
router.post('/chat/rooms/:roomId/seen', datingController.markSeen);
router.get('/chat/unread-count', datingController.getUnreadCount);

import * as mysteryController from './dating.mystery.controller.js';

// Mystery Challenge routes
router.post('/mystery/initiate', mysteryController.initiateMysteryChallenge);
router.post('/mystery/:challengeId/respond', mysteryController.respondToMysteryChallenge);
router.get('/mystery/invitations', mysteryController.getMysteryInvitations);
router.get('/mystery/history', mysteryController.getMysteryHistory);
router.post('/mystery/:challengeId/confirm-venue', mysteryController.confirmMysteryVenue);
router.get('/mystery/:challengeId/partner-photo', mysteryController.getPartnerPhotoReveal);
router.post('/mystery/:challengeId/simulate-checkin', mysteryController.simulateGpsCheckIn);
router.post('/mystery/:challengeId/meeting-point', mysteryController.setMysteryMeetingPoint);
router.post('/mystery/:challengeId/gps-checkin', mysteryController.performMysteryGpsCheckIn);
router.post('/mystery/:challengeId/complete', mysteryController.completeMysteryChallenge);

// Safety & Moderation routes
router.post('/safety/emergency-contacts', safetyController.addEmergencyContact);
router.get('/safety/emergency-contacts', safetyController.listEmergencyContacts);
router.delete('/safety/emergency-contacts/:id', safetyController.deleteEmergencyContact);
router.post('/safety/sos', safetyController.triggerSos);
router.post('/safety/challenges/:id/rate', safetyController.submitChallengeRating);
router.post('/safety/challenges/:id/cancel', safetyController.cancelChallenge);
router.get('/safety/incidents', safetyController.listIncidents);
router.patch('/safety/incidents/:id/resolve', safetyController.resolveIncident);

export default router;

