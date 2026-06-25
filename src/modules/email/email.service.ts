import nodemailer from 'nodemailer';
import { config } from '../../config/index.js';
import logger from '../../utils/logger.js';

// Initialize Nodemailer transporter with Brevo SMTP settings
const transporter = nodemailer.createTransport({
  host: 'smtp-relay.brevo.com',
  port: 587,
  secure: false,
  auth: {
    user: config.email.brevoSmtpLogin,
    pass: config.email.brevoSmtpKey,
  },
});

export const sendWelcomeEmail = async (toEmail: string, displayName: string): Promise<void> => {
  const fromEmail = config.email.fromEmail || 'MyMatching <noreply@mymatching.app>';
  
  const htmlTemplate = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Welcome to MyMatching</title>
      <style>
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
          background-color: #f4f4f5;
          margin: 0;
          padding: 0;
          color: #18181b;
        }
        .container {
          max-width: 600px;
          margin: 40px auto;
          background-color: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);
        }
        .header {
          background-color: #064E3B; /* Deep Trust Green */
          padding: 32px;
          text-align: center;
        }
        .header h1 {
          color: #ffffff;
          margin: 0;
          font-size: 24px;
          font-weight: 800;
          letter-spacing: -0.5px;
        }
        .content {
          padding: 40px 32px;
        }
        .content h2 {
          font-size: 20px;
          font-weight: 700;
          margin-top: 0;
          color: #18181b;
        }
        .content p {
          font-size: 16px;
          line-height: 1.6;
          color: #3f3f46;
          margin-bottom: 24px;
        }
        .btn-container {
          text-align: center;
          margin: 40px 0;
        }
        .btn {
          display: inline-block;
          background-color: #064E3B;
          color: #ffffff !important;
          text-decoration: none;
          padding: 14px 28px;
          border-radius: 8px;
          font-weight: 600;
          font-size: 16px;
        }
        .footer {
          background-color: #fafafa;
          padding: 24px;
          text-align: center;
          border-top: 1px solid #e4e4e7;
        }
        .footer p {
          margin: 0;
          font-size: 14px;
          color: #71717a;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1>MyMatching</h1>
        </div>
        <div class="content">
          <h2>Welcome aboard, ${displayName}! 👋</h2>
          <p>
            We are absolutely thrilled to have you join MyMatching. You're now part of a community built entirely on <strong>real-world trust and genuine connections</strong>.
          </p>
          <p>
            Your account is set up, and you're ready to start exploring activities and meeting verified, reliable people in your area.
          </p>
          <div class="btn-container">
            <a href="https://mymatching.app" class="btn">Explore Activities Now</a>
          </div>
          <p>
            If you have any questions or need help getting started, just reply to this email. We're always here to help.
          </p>
          <p>
            Stay reliable,<br>
            <strong>The MyMatching Team</strong>
          </p>
        </div>
        <div class="footer">
          <p>&copy; ${new Date().getFullYear()} MyMatching. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;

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

