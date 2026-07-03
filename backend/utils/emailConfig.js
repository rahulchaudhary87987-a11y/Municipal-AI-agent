// Ethereal SMTP for testing (register free at https://ethereal.email)
// Replace with your generated credentials after signup

const EMAIL_CONFIG = {
  host: 'smtp.ethereal.email',
  port: 587,
  secure: false, // true for 465, false for other ports
  auth: {
    user: process.env.ETHEREAL_USER || 'REPLACE_WITH_YOUR_ETHEREAL_USER', 
    pass: process.env.ETHEREAL_PASS || 'REPLACE_WITH_YOUR_ETHEREAL_PASS'
  }
};

module.exports = EMAIL_CONFIG;

