// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const getPasswordResetEmailTemplate = (resetUrl: string, frontendUrl: string): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; background-color: #f4f5f7; margin: 0; padding: 0; }
    .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }
    .header { background-color: #064E3B; padding: 30px; text-align: center; }
    .header h1 { color: #ffffff; margin: 0; font-size: 24px; letter-spacing: 1px; display: inline-block; vertical-align: middle; }
    .header img { width: 32px; height: 32px; vertical-align: middle; margin-right: 12px; display: inline-block; }
    .content { padding: 40px 30px; text-align: left; color: #333333; line-height: 1.6; }
    .content h2 { color: #064E3B; margin-top: 0; }
    .button-container { text-align: center; margin: 30px 0; }
    .button { background-color: #064E3B; color: #ffffff; padding: 14px 28px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block; }
    .footer { background-color: #f9fafb; padding: 20px; text-align: center; font-size: 12px; color: #6b7280; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <img src="https://mymatching-app.vercel.app/logo.png" alt="Logo">
      <h1>MyMatching</h1>
    </div>
    <div class="content">
      <h2>Password Reset Request</h2>
      <p>Hello,</p>
      <p>We received a request to reset your password for your MyMatching account. If you didn't make this request, you can safely ignore this email.</p>
      <p>To reset your password, click the button below:</p>
      <div class="button-container">
        <a href="${resetUrl}" class="button" style="color: #ffffff;">Reset Password</a>
      </div>
      <p>This link will expire in 15 minutes.</p>
      <p>If you're having trouble clicking the password reset button, copy and paste the URL below into your web browser:</p>
      <p style="word-break: break-all; font-size: 12px; color: #064E3B;">${resetUrl}</p>
    </div>
    <div class="footer">
      <p>&copy; ${new Date().getFullYear()} MyMatching. All rights reserved.</p>
    </div>
  </div>
</body>
</html>
  `;
};
