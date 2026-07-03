const express = require('express');
const router  = express.Router();
const multer  = require('multer');
const path    = require('path');
const { verifyToken } = require('../middleware/auth');
const {
  submitComplaint, getComplaints, getComplaintById,
  updateStatus, deleteComplaint, classifyDescription
} = require('../controllers/complaintController');
const { register, login, getProfile } = require('../controllers/authController');

// Multer — save photos to backend/uploads/
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, path.join(__dirname, '../uploads')),
  filename:    (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  }
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp/;
    if (allowed.test(path.extname(file.originalname).toLowerCase()) && allowed.test(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files allowed.'));
    }
  }
});

// Auth routes (public)
router.post('/auth/register', register);
router.post('/auth/login',    login);
router.get('/auth/me',        verifyToken, getProfile);

// Complaint routes (protected)
router.post('/complaint',             verifyToken, upload.single('photo'), submitComplaint);
router.get('/complaints',             verifyToken, getComplaints);
router.get('/complaint/:ticketId',    verifyToken, getComplaintById);
router.put('/update-status',          verifyToken, updateStatus);
router.delete('/complaint/:ticketId', verifyToken, deleteComplaint);
router.post('/classify',              classifyDescription); // keep public for live preview

module.exports = router;
