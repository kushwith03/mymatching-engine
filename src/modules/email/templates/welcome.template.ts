import { getEmailLayout } from './components/layout.template.js';

export const getWelcomeEmailTemplate = (displayName: string, frontendUrl: string): string => {
  const content = `
    <!-- Illustration Header -->
    <div class="illustration-wrapper">
      <!-- HD Illustration Header -->
      <img src="https://iili.io/CA3wmPt.png" alt="Community meeting" width="600" style="width: 100%; height: auto; display: block; border-radius: 0;">
    </div>

    <div class="content-body">
      <h2 class="greeting">Welcome aboard, \${displayName}!&nbsp;👋</h2>
      
      <p class="paragraph">
        We are absolutely thrilled to have you join MyMatching. You've just unlocked access to a community built entirely on <strong>real-world trust</strong> and genuine connections.
      </p>

      <p class="paragraph">
        Your account is securely set up and ready to go. The next step is simple: find an activity nearby, RSVP, and meet some great people.
      </p>

      <div class="btn-container">
        <!--[if mso]>
        <v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" xmlns:w="urn:schemas-microsoft-com:office:word" href="\${frontendUrl}" style="height:54px;v-text-anchor:middle;width:520px;" arcsize="16%" stroke="f" fillcolor="#064e3b">
          <w:anchorlock/>
          <center style="color:#ffffff;font-family:sans-serif;font-size:16px;font-weight:bold;">Explore Activities Now</center>
        </v:roundrect>
        <![endif]-->
        <!--[if !mso]><!-->
        <a href="\${frontendUrl}" class="btn">Explore Activities Now</a>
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
  `;

  return getEmailLayout({
    title: 'Welcome to MyMatching',
    content
  });
};
