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
    /* Reset styles */
    body, p, h1, h2, h3, h4, h5, h6, table, td, div {
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    body {
      background-color: #f0fdf4; /* Very light green tint */
      color: #374151;
      -webkit-font-smoothing: antialiased;
      -webkit-text-size-adjust: none;
      width: 100% !important;
    }
    table {
      border-collapse: collapse;
      mso-table-lspace: 0pt;
      mso-table-rspace: 0pt;
    }
    img {
      border: 0;
      line-height: 100%;
      outline: none;
      text-decoration: none;
      max-width: 100%;
    }
    /* Layout */
    .wrapper {
      width: 100%;
      background-color: #f0fdf4;
      padding: 40px 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
    }
    /* Header */
    .header {
      background-color: #064e3b; /* Deep Trust Green */
      padding: 24px 30px;
      text-align: center;
    }
    .header-logo {
      color: #ffffff;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: -0.5px;
      margin: 0;
    }
    /* Body */
    .content {
      padding: 0;
    }
    /* Illustration */
    .illustration-wrapper {
      width: 100%;
      background-color: #ffffff;
      text-align: center;
      border-bottom: 1px solid #f3f4f6;
    }
    .content-body {
      padding: 40px;
    }
    .greeting {
      font-size: 26px;
      font-weight: 700;
      color: #064e3b;
      margin-bottom: 16px;
    }
    .paragraph {
      font-size: 16px;
      line-height: 1.6;
      color: #4b5563;
      margin-bottom: 24px;
    }
    
    /* Button */
    .btn-container {
      text-align: center;
      margin: 30px 0;
    }
    .btn {
      display: block;
      background-color: #064e3b;
      color: #ffffff !important;
      font-size: 16px;
      font-weight: 600;
      text-decoration: none;
      padding: 16px 24px;
      border-radius: 8px; /* Rounded corners */
      text-align: center;
      transition: background-color 0.2s ease;
      mso-padding-alt: 16px 24px;
    }

    /* Featured Activities */
    .featured-section {
      margin-top: 40px;
      margin-bottom: 30px;
      border-top: 1px solid #e5e7eb;
      border-bottom: 1px solid #e5e7eb;
      padding: 30px 0;
    }
    .featured-title {
      font-size: 20px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 20px;
    }
    .cards-container {
      width: 100%;
    }
    .card-td {
      width: 31%;
      vertical-align: top;
    }
    .card-spacer {
      width: 3.5%;
    }
    .activity-card {
      background-color: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 12px;
      overflow: hidden;
      width: 100%;
    }
    .activity-img {
      width: 100%;
      height: 120px;
      object-fit: cover;
      display: block;
      border-bottom: 1px solid #f3f4f6;
    }
    .activity-body {
      padding: 16px 12px;
    }
    .activity-title {
      font-size: 14px;
      font-weight: 700;
      color: #111827;
      margin-bottom: 8px;
      line-height: 1.3;
    }
    .activity-info {
      font-size: 11px;
      color: #6b7280;
      line-height: 1.4;
    }
    
    /* Footer */
    .footer {
      background-color: #f3f4f6;
      padding: 24px 40px;
      text-align: center;
    }
    .footer-text {
      font-size: 12px;
      line-height: 1.5;
      color: #6b7280;
      margin-bottom: 8px;
    }
    .footer-links {
      margin-top: 10px;
    }
    .footer-link {
      color: #059669;
      text-decoration: none;
      font-size: 12px;
      margin: 0 8px;
    }

    @media screen and (max-width: 600px) {
      .wrapper { padding: 16px 10px; }
      .content-body { padding: 24px 20px; }
      .header { padding: 20px; }
      
      /* Mobile stack for featured cards */
      .card-td {
        display: block !important;
        width: 100% !important;
        margin-bottom: 20px;
      }
      .card-spacer {
        display: none !important;
      }
      .activity-img {
        height: 180px !important;
      }
      .node-circle { width: 24px; height: 24px; line-height: 24px; }
    }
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
