import nodemailer from 'nodemailer';
import { config } from '../../config/index.js';
import logger from '../../utils/logger.js';
import { getWelcomeEmailTemplate } from './templates/welcome.template.js';

// Initialize Nodemailer transporter with Brevo SMTP settings
const transporter = nodemailer.createTransport({
  host: 'smtp-relay.brevo.com',
  port: 465, // Use 465 instead of 587 to bypass cloud provider port blocks
  secure: true,
  auth: {
    user: config.email.brevoSmtpLogin,
    pass: config.email.brevoSmtpKey,
  },
});
export const sendWelcomeEmail = async (toEmail: string, displayName: string): Promise<void> => {
  const fromEmail = config.email.fromEmail || 'MyMatching <noreply@mymatching.app>';
  
  const htmlTemplate = getWelcomeEmailTemplate(displayName, config.frontendUrl);

  try {
    const info = await transporter.sendMail({
      from: fromEmail,
      to: toEmail,
      subject: 'Welcome to MyMatching! 🎉',
      html: htmlTemplate,
    });
    logger.info(`Welcome email sent to ${toEmail}: ${info.messageId}`);
  } catch (error) {
    logger.error('Failed to send welcome email', { error, toEmail });
    throw error;
  }
};

