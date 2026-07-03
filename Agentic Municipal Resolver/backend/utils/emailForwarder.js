const nodemailer = require('nodemailer');

/**
 * Forward complaint to assigned department via email
 */
async function forwardToDepartment(complaint) {
  try {
    // Dept-specific emails (demo addresses - update for prod)
    const deptEmails = {
      'Sanitation Department': 'sanitation@municipal.demo',
      'Water Department': 'water@municipal.demo',
      'Electricity Department': 'electricity@municipal.demo',
      'Public Works Department': 'publicworks@municipal.demo',
      'Parks & Recreation': 'parks@municipal.demo',
      'Public Safety': 'safety@municipal.demo',
      'Municipal Services': 'services@municipal.demo',
      'General Municipal Services': 'general@municipal.demo'
    };

    const deptEmail = deptEmails[complaint.department.dept] || 'complaints@municipal.demo';
    const priorityAlert = complaint.priority.level === 'Critical' ? '🚨 CRITICAL PRIORITY 🚨' : 
                         complaint.priority.level === 'High' ? '⚠️ HIGH PRIORITY ⚠️' : '';

    const mailOptions = {
      from: '"Municipal Resolver" <agent@municipal.demo>',
      to: deptEmail,
      subject: `${priorityAlert} New Complaint ${complaint.ticketId} - ${complaint.issueType}`,
      html: `
<!DOCTYPE html>
<html>
<head><title>New Complaint #${complaint.ticketId}</title></head>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <h2 style="color: #dc2626;">📋 New Complaint Assigned</h2>
  
  <div style="background: #f8f9fa; padding: 20px; border-left: 4px solid #ca8a04;">
    <h3>${complaint.ticketId}</h3>
    <p><strong>Issue Type:</strong> ${complaint.issueType}</p>
    <p><strong>Priority:</strong> <span style="color: ${complaint.priority.color}; font-weight: bold;">${complaint.priority.icon} ${complaint.priority.level}</span></p>
    <p><strong>Reporter:</strong> ${complaint.name}</p>
    <p><strong>Location:</strong> ${complaint.location}</p>
    ${complaint.latitude ? `<p><strong>GPS:</strong> <a href="https://www.openstreetmap.org/?mlat=${complaint.latitude}&mlon=${complaint.longitude}&zoom=17" target="_blank">View Map</a></p>` : ''}
    <p><strong>ETA:</strong> ${complaint.estimatedResolutionDays} working days</p>
    <p><strong>Submitted:</strong> ${new Date(complaint.submittedAt).toLocaleString()}</p>
  </div>

  <h4>Description:</h4>
  <p style="background: #fff3cd; padding: 15px; border-radius: 5px; border-left: 4px solid #ffc107;">
    ${complaint.description.replace(/\n/g, '<br>')}
  </p>

  ${complaint.photoPath ? `
  <h4>Photo Evidence:</h4>
  <img src="http://localhost:3000${complaint.photoPath}" alt="Complaint photo" style="max-width: 100%; height: auto; border-radius: 8px;">
  ` : ''}

  <hr>
  <p><em>Auto-forwarded by Agentic Municipal Resolver AI Agent</em></p>
  <p>View dashboard: <a href="http://localhost:3000">localhost:3000</a></p>
</body>
</html>
      `
    };

    // Use transporter from server.js (passed or global)
    const transporter = global.nodemailerTransporter;
    if (!transporter) {
      console.log('⚠️ Email transporter not configured. Skipping forward.');
      return;
    }

    await transporter.sendMail(mailOptions);
    console.log(`📧 Forwarded ${complaint.ticketId} → ${deptEmail}`);
  } catch (error) {
    console.error(`❌ Email forward failed for ${complaint.ticketId}:`, error.message);
  }
}

module.exports = { forwardToDepartment };

