import * as participationRepository from './participation.repository.js';
import { createJoinRequest, JoinRequestDTO } from './services/participation.join.service.js';
import { transitionStatus } from './services/participation.transition.service.js';

export { createJoinRequest, type JoinRequestDTO, transitionStatus };

export const findByActivityAndUser = async (aId: string, uId: string) =>
  participationRepository.findByActivityAndUser(aId, uId);

export const listByActivity = async (id: string) => participationRepository.listByActivity(id);
