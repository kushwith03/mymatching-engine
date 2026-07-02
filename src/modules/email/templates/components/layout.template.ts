import { emailLayoutStyles } from './layout.styles.js';

export interface EmailLayoutOptions {
  title: string;
  content: string;
}

export const getEmailLayout = ({ title, content }: EmailLayoutOptions): string => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <!--[if mso]>
  <noscript>
    <xml>
      <o:OfficeDocumentSettings>
        <o:PixelsPerInch>96</o:PixelsPerInch>
      </o:OfficeDocumentSettings>
    </xml>
  </noscript>
  <![endif]-->
  <style>
    ${emailLayoutStyles}
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <div class="container">
            
            <!-- Header -->
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td class="header" style="text-align: center;">
                  <img src="${process.env.FRONTEND_URL || 'https://mymatching-app.vercel.app'}/logo.png" alt="Logo" style="width: 32px; height: 32px; vertical-align: middle; margin-right: 12px; display: inline-block;">
                  <h1 class="header-logo" style="display: inline-block; vertical-align: middle; margin: 0;">MyMatching</h1>
                </td>
              </tr>
            </table>

            <!-- Content -->
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td class="content">
                  ${content}
                </td>
              </tr>
            </table>

            <!-- Footer -->
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td class="footer">
                  <p class="footer-text">
                    You're receiving this email because you signed up for MyMatching.
                  </p>
                  <p class="footer-text" style="margin-bottom: 0;">
                    &copy; ${new Date().getFullYear()} MyMatching. All rights reserved.
                  </p>
                  <div class="footer-links">
                    <span class="footer-link" style="color: #059669; cursor: default;">Privacy Policy</span>
                    <span class="footer-link" style="color: #059669; cursor: default;">Terms of Service</span>
                  </div>
                </td>
              </tr>
            </table>

          </div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>
`;
