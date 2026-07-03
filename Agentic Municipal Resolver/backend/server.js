/**
 * AGENTIC MUNICIPAL RESOLVER — Server
 * Features: AI classify, Photo upload, Browser GPS
 */
const express = require('express');
const cors    = require('cors');
const nodemailer = require('nodemailer');
const path    = require('path');
const logger  = require('./middleware/logger');
const complaintRoutes = require('./routes/complaintRoutes');
const EMAIL_CONFIG = require('./utils/emailConfig');
const { seedDepartments } = require('./controllers/authController');

// Seed default department accounts
seedDepartments();

// Email forwarding - initialize when creds ready (disabled by default)
if (process.env.ETHEREAL_USER && process.env.ETHEREAL_PASS) {
  const transporter = nodemailer.createTransport({
    host: 'smtp.ethereal.email',
    port: 587,
    secure: false,
    auth: {
      user: process.env.ETHEREAL_USER,
      pass: process.env.ETHEREAL_PASS
    }
  });
  global.nodemailerTransporter = transporter;
  transporter.verify((error) => {
    if (error) console.log('⚠️ Email config failed:', error.message);
    else console.log('✅ Email forwarding enabled!');
  });
} else {
  console.log('📧 Email forwarding ready - set ETHEREAL_USER/PASS env vars to enable');
}

const app  = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(logger);

// Serve uploaded photos
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Serve frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// API routes
app.use('/api', complaintRoutes);

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok', version: '2.0.0', timestamp: new Date().toISOString() }));

// SPA fallback
app.get('*', (req, res) => res.sendFile(path.join(__dirname, '../frontend/index.html')));

// Error handler
app.use((err, req, res, next) => {
  console.error('❌', err.message);
  res.status(500).json({ success: false, message: err.message || 'Server error' });
});

app.listen(PORT, () => {
  console.log('\n╔══════════════════════════════════════════════════╗');
  console.log('║   🏛️  Agentic Municipal Resolver — ONLINE         ║');
  console.log('╚══════════════════════════════════════════════════╝');
  console.log(`\n  🌐 App:  http://localhost:${PORT}`);
  console.log(`  🔌 API:  http://localhost:${PORT}/api`);
  console.log('\n  AI classify + Photo upload + Browser GPS ready!\n');
});

module.exports = app;