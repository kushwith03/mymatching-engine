import * as userRepository from './user.repository.js';
import { UserReport, UserBlock, CreateReportDTO } from './user.types.js';

export const reportUser = async (
  reporterId: string,
  data: CreateReportDTO,
): Promise<UserReport> => {
  return userRepository.createReport(reporterId, data);
};

export const blockUser = async (userId: string, blockedUserId: string): Promise<UserBlock> => {
  return userRepository.createBlock(userId, blockedUserId);
};

export const unblockUser = async (userId: string, blockedUserId: string): Promise<number> => {
  return userRepository.removeBlock(userId, blockedUserId);
};

export const listBlockedUsers = async (userId: string): Promise<UserBlock[]> => {
  return userRepository.listBlocks(userId);
};

export const isUserBlocked = async (userId: string, targetUserId: string): Promise<boolean> => {
  return userRepository.isBlocked(userId, targetUserId);
};
