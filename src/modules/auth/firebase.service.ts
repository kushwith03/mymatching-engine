import { initializeApp, getApps } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import logger from '../../utils/logger.js';

// Initialize Firebase Admin without credentials for local dev or with default credentials
// Since we only need to verify ID tokens, initializeApp() is sufficient.
if (!getApps().length) {
  try {
    if (!process.env.FIREBASE_PROJECT_ID) {
      if (process.env.NODE_ENV === 'test') {
        process.env.FIREBASE_PROJECT_ID = 'demo-test-project';
      } else {
        throw new Error('FIREBASE_PROJECT_ID environment variable is missing.');
      }
    }
    
    initializeApp({
      projectId: process.env.FIREBASE_PROJECT_ID,
    });
    logger.info('Firebase Admin SDK initialized successfully.');
  } catch (error) {
    logger.error('Failed to initialize Firebase Admin SDK:', error);
  }
}

/**
 * Verifies a Firebase ID token and returns the decoded token payload.
 */
export const verifyIdToken = async (idToken: string) => {
  try {
    const decodedToken = await getAuth().verifyIdToken(idToken);
    return decodedToken;
  } catch (error) {
    logger.error('Error verifying Firebase ID token:', error);
    throw new Error('Invalid Firebase ID token');
  }
};

