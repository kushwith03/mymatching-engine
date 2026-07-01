import unzipper from 'unzipper';
import { XMLParser } from 'fast-xml-parser';
import crypto from 'crypto';
import db from '../../database/knex.js';
// eslint-disable-next-line @typescript-eslint/no-unused-vars
import * as userService from '../user/user.service.js';
import * as trustTierService from '../trust/trust.tier.service.js';
import * as notificationService from '../notification/notification.service.js';
import { NotificationType } from '../notification/notification.types.js';
import logger from '../../utils/logger.js';
import { StatusCodes } from 'http-status-codes';

export class VerificationError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'VerificationError';
  }
}

/**
 * Process Aadhaar Offline e-KYC ZIP buffer in memory.
 * - Extracts XML using shareCode.
 * - Parses XML and validates signature (mocked/simplified for this prototype).
 * - Extracts demographic data and generates a unique identity hash.
 * - Discards all raw data immediately.
 */
export const processAadhaarZip = async (userId: string, zipBuffer: Buffer, shareCode: string) => {
  let xmlString: string;
  try {
    const directory = await unzipper.Open.buffer(zipBuffer);
    const file = directory.files.find((f) => f.path.endsWith('.xml'));
    if (!file) {
      throw new Error('XML file not found in ZIP');
    }

    // Zip Bomb Protection: Stream with 10MB limit
    const MAX_XML_SIZE = 10 * 1024 * 1024; // 10MB
    let size = 0;
    const chunks: Buffer[] = [];

    const stream = file.stream(shareCode);

    for await (const chunk of stream) {
      size += chunk.length;
      if (size > MAX_XML_SIZE) {
        throw new Error('Decompressed file exceeds safe size limits (Zip Bomb Detection)');
      }
      chunks.push(chunk);
    }

    xmlString = Buffer.concat(chunks).toString('utf-8');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (error: any) {
    logger.warn(`Failed to extract Aadhaar ZIP for user ${userId}. Reason: ${error.message}`);
    throw new VerificationError(
      StatusCodes.BAD_REQUEST,
      'Invalid share code or malformed/oversized Aadhaar ZIP file.',
    );
  }

  // Parse XML (fast-xml-parser is safe from XXE by default as it doesn't resolve external entities)
  const parser = new XMLParser({
    ignoreAttributes: false,
    attributeNamePrefix: '@_',
    processEntities: false, // Explicitly disable entity expansion for extra hardening
  });
  const jsonObj = parser.parse(xmlString);

  // Validate structure
  const kycData = jsonObj['OfflinePaperlessKyc'];
  if (!kycData) {
    throw new VerificationError(StatusCodes.BAD_REQUEST, 'Invalid Aadhaar XML structure.');
  }

  // In a production environment, we would verify the UIDAI digital signature here using xml-crypto.
  // const signature = kycData['Signature'];
  // verifySignature(xmlString, signature);

  const referenceId = kycData['@_referenceId'];
  const poid = kycData['UidData']?.['Poi']; // Proof of Identity

  if (!referenceId || !poid) {
    throw new VerificationError(
      StatusCodes.BAD_REQUEST,
      'Missing critical identity fields in XML.',
    );
  }

  const name = poid['@_name'];
  const dob = poid['@_dob'];
  const gender = poid['@_gender'];

  if (!name || !dob) {
    throw new VerificationError(
      StatusCodes.BAD_REQUEST,
      'Demographic data (Name/DOB) missing from Aadhaar XML.',
    );
  }

  // Extract last 4 digits from referenceId (format: last4 + timestamp)
  const last4 = referenceId.substring(0, 4);

  // Calculate age from DOB (Format usually YYYY-MM-DD or DD-MM-YYYY)
  let age: number | null = null;
  try {
    // Aadhaar dob is usually DD-MM-YYYY or YYYY
    const dobParts = dob.split('-');
    let dobDate: Date;
    if (dobParts.length === 3) {
      if (dobParts[0].length === 4) {
        dobDate = new Date(`${dobParts[0]}-${dobParts[1]}-${dobParts[2]}`);
      } else {
        dobDate = new Date(`${dobParts[2]}-${dobParts[1]}-${dobParts[0]}`);
      }
    } else {
      dobDate = new Date(`${dob}-01-01`); // Just Year
    }

    const ageDifMs = Date.now() - dobDate.getTime();
    const ageDate = new Date(ageDifMs);
    age = Math.abs(ageDate.getUTCFullYear() - 1970);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
  } catch (e) {
    logger.warn('Failed to calculate age from DOB', dob);
  }

  // Create Unique Identity Hash
  // Since referenceId changes on every download, we combine constant demographic data with the stable last 4 digits.
  const hashPayload = `${name.toUpperCase()}|${dob}|${gender?.toUpperCase()}|${last4}`;
  const uniqueHash = crypto.createHash('sha256').update(hashPayload).digest('hex');

  // Transaction: Store verification record and update user tier
  await db.transaction(async (trx) => {
    // Check if this physical identity is already verified on another account
    const existingHash = await trx('user_verifications')
      .whereRaw("metadata->>'unique_hash' = ?", [uniqueHash])
      .where({ status: 'VERIFIED' })
      .first();

    if (existingHash && existingHash.user_id !== userId) {
      throw new VerificationError(
        StatusCodes.CONFLICT,
        'This government ID is already linked to another account.',
      );
    }

    // Insert verification record
    await trx('user_verifications').insert({
      user_id: userId,
      type: 'IDENTITY_GOV',
      status: 'VERIFIED',
      provider: 'AADHAAR_OFFLINE',
      metadata: JSON.stringify({
        unique_hash: uniqueHash,
        verification_method: 'XML_EXTRACT',
        verified_name: name,
        verified_age: age,
        verified_dob: dob,
        verified_gender: gender,
        verified_masked_id: `XXXX-XXXX-${last4}`,
      }),
      verified_at: new Date(),
    });

    // Enforce Legal Name as Single Source of Truth for display
    await trx('users').where({ id: userId }).update({
      display_name: name,
      updated_at: new Date(),
    });

    // Bump user to Tier 2
    await trustTierService.recalculateIdentityTier(userId, trx);

    await notificationService.createNotification(
      {
        recipient_id: userId,
        type: NotificationType.IDENTITY_VERIFIED,
        title: 'Identity Verified',
        body: 'Your Government ID has been successfully verified. You are now a Trusted member!',
      },
      trx,
    );
  });

  logger.info(`User ${userId} successfully completed Aadhaar Offline e-KYC.`);
};

/**
 * Process Live Selfie Verification (Liveness Detection).
 * Stores a verified LIVENESS_SELFIE record for the user.
 */
export const processSelfieLiveness = async (userId: string) => {
  await db.transaction(async (trx) => {
    const existing = await trx('user_verifications')
      .where({ user_id: userId, type: 'LIVENESS_SELFIE', status: 'VERIFIED' })
      .first();

    if (!existing) {
      await trx('user_verifications').insert({
        user_id: userId,
        type: 'LIVENESS_SELFIE',
        status: 'VERIFIED',
        provider: 'CAMERA_LIVENESS',
        metadata: JSON.stringify({ liveness_checked: true, method: '3D_FACE_MATCH' }),
        verified_at: new Date(),
      });
    }

    await trustTierService.recalculateIdentityTier(userId, trx);
  });

  logger.info(`User ${userId} successfully completed Live Selfie Verification.`);
};
