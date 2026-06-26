export const getWelcomeEmailTemplate = (displayName: string, frontendUrl: string): string => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Welcome to MyMatching</title>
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
                  <img src="https://mymatching-app.vercel.app/logo.png" alt="Logo" style="width: 32px; height: 32px; vertical-align: middle; margin-right: 12px; display: inline-block;">
                  <h1 class="header-logo" style="display: inline-block; vertical-align: middle; margin: 0;">MyMatching</h1>
                </td>
              </tr>
            </table>

            <!-- Content -->
            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0">
              <tr>
                <td class="content">
                  
                  <!-- Illustration Header -->
                  <div class="illustration-wrapper">
                    <!-- HD Illustration Header -->
                    <img src="https://iili.io/CA3wmPt.png" alt="Community meeting" width="600" style="width: 100%; height: auto; display: block; border-radius: 0;">
                  </div>

                  <div class="content-body">
                    <h2 class="greeting">Welcome aboard, ${displayName}!&nbsp;👋</h2>
                    
                    <p class="paragraph">
                      We are absolutely thrilled to have you join MyMatching. You've just unlocked access to a community built entirely on <strong>real-world trust</strong> and genuine connections.
                    </p>
                    


                    <p class="paragraph">
                      Your account is securely set up and ready to go. The next step is simple: find an activity nearby, RSVP, and meet some great people.
                    </p>

                    <div class="btn-container">
                      <!--[if mso]>
                      <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="${frontendUrl}" style="height:54px;v-text-anchor:middle;width:520px;" arcsize="16%" stroke="f" fillcolor="#064e3b">
                        <w:anchorlock/>
                        <center style="color:#ffffff;font-family:sans-serif;font-size:16px;font-weight:bold;">Explore Activities Now</center>
                      </v:roundrect>
                      <![endif]-->
                      <!--[if !mso]><!-->
                      <a href="${frontendUrl}" class="btn">Explore Activities Now</a>
                      <!--<![endif]-->
                    </div>

                    <!-- Featured Activities -->
                    <div class="featured-section">
                      <h3 class="featured-title">Featured Activities</h3>
                      <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="cards-container">
                        <tr>
                          <!-- Card 1 -->
                          <td class="card-td">
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="activity-card">
                              <tr>
                                <td>
                                  <img src="https://images.unsplash.com/photo-1551632811-561732d1e306?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80" alt="Hike" class="activity-img">
                                </td>
                              </tr>
                              <tr>
                                <td class="activity-body">
                                  <div class="activity-title">Sunset Hike & Social</div>
                                  <div class="activity-info">Sat, Oct 26 &bull; 5:00 PM<br>Los Angeles, CA</div>
                                </td>
                              </tr>
                            </table>
                          </td>
                          <td class="card-spacer"></td>
                          <!-- Card 2 -->
                          <td class="card-td">
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="activity-card">
                              <tr>
                                <td>
                                  <img src="https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80" alt="Badminton" class="activity-img">
                                </td>
                              </tr>
                              <tr>
                                <td class="activity-body">
                                  <div class="activity-title">Weekend Badminton Match</div>
                                  <div class="activity-info">Sun, Oct 27 &bull; 8:00 AM<br>Local Sports Club</div>
                                </td>
                              </tr>
                            </table>
                          </td>
                          <td class="card-spacer"></td>
                          <!-- Card 3 -->
                          <td class="card-td">
                            <table role="presentation" width="100%" border="0" cellspacing="0" cellpadding="0" class="activity-card">
                              <tr>
                                <td>
                                  <img src="https://images.unsplash.com/photo-1531415074968-036ba1b575da?ixlib=rb-4.0.3&auto=format&fit=crop&w=300&q=80" alt="Cricket" class="activity-img">
                                </td>
                              </tr>
                              <tr>
                                <td class="activity-body">
                                  <div class="activity-title">Sunday Morning Cricket</div>
                                  <div class="activity-info">Sun, Oct 27 &bull; 6:30 AM<br>City Cricket Ground</div>
                                </td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                    </div>

                    <p class="paragraph" style="margin-bottom: 0;">
                      If you have any questions or need help navigating the platform, just reply to this email. Our support team is always here for you.
                    </p>
                    
                    <p class="paragraph" style="margin-top: 24px; margin-bottom: 0;">
                      Stay reliable,<br>
                      <strong>The MyMatching Team</strong>
                    </p>
                  </div>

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
