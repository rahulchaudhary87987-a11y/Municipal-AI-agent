/**
 * Complaint Controller
 * Handles submit, fetch, update status, delete
 */
const fs   = require('fs');
const path = require('path');
const { processComplaint, classifyIssueType } = require('./agentController');
const { forwardToDepartment } = require('../utils/emailForwarder');

const DATA_FILE = path.join(__dirname, '../data/complaints.json');

function readComplaints()      { try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8')); } catch { return []; } }
function writeComplaints(data) { fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2)); }

// Helper: filter complaints based on user role
function filterComplaintsByRole(complaints, user) {
  if (!user) return complaints;
  if (user.role === 'department') {
    // Department users see only complaints assigned to their department
    return complaints.filter(c => c.department && c.department.dept === user.department);
  }
  // Regular users see only their own complaints
  return complaints.filter(c => c.userId === user.id);
}

// POST /api/complaint
const submitComplaint = (req, res) => {
  try {
    const { name, description, location, latitude, longitude } = req.body;

    if (!name || !description || !location)
      return res.status(400).json({ success: false, message: 'Name, description, and location are required.' });

    if (description.trim().length < 10)
      return res.status(400).json({ success: false, message: 'Description must be at least 10 characters.' });

    const photoPath = req.file ? `/uploads/${req.file.filename}` : null;

    const processed = processComplaint({
      name, description, location,
      latitude:  latitude  || null,
      longitude: longitude || null,
      photoPath
    });

    // Link complaint to logged-in user
    if (req.user) {
      processed.userId = req.user.id;
      processed.userName = req.user.name;
      processed.userEmail = req.user.email;
    }

    const complaints = readComplaints();
    complaints.unshift(processed);
    writeComplaints(complaints);

    // Forward to department
    forwardToDepartment(processed).catch(console.error);

    console.log(`✅ ${processed.ticketId} | ${processed.issueType} | ${processed.priority.level} | → ${processed.department.dept}`);

    return res.status(201).json({ success: true, message: 'Complaint submitted successfully.', data: processed });
  } catch (err) {
    console.error('Submit error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// GET /api/complaints
const getComplaints = (req, res) => {
  try {
    let complaints = readComplaints();
    const { status, priority, sortBy } = req.query;

    // Filter by user role
    complaints = filterComplaintsByRole(complaints, req.user);

    if (status   && status   !== 'All') complaints = complaints.filter(c => c.status === status);
    if (priority && priority !== 'All') complaints = complaints.filter(c => c.priority.level === priority);

    if (sortBy === 'oldest') complaints = complaints.reverse();
    else if (sortBy === 'priority') {
      const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
      complaints  = complaints.sort((a, b) => (order[a.priority.level] ?? 4) - (order[b.priority.level] ?? 4));
    }

    const stats = {
      total:      complaints.length,
      pending:    complaints.filter(c => c.status === 'Pending').length,
      inProgress: complaints.filter(c => c.status === 'In Progress').length,
      resolved:   complaints.filter(c => c.status === 'Resolved').length,
      critical:   complaints.filter(c => c.priority.level === 'Critical').length,
    };

    return res.status(200).json({ success: true, stats, count: complaints.length, data: complaints });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// GET /api/complaint/:ticketId
const getComplaintById = (req, res) => {
  try {
    const complaint = readComplaints().find(c => c.ticketId === req.params.ticketId);
    if (!complaint) return res.status(404).json({ success: false, message: 'Complaint not found.' });
    return res.status(200).json({ success: true, data: complaint });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// PUT /api/update-status
const updateStatus = (req, res) => {
  try {
    const { ticketId, status, note } = req.body;
    const VALID = ['Pending', 'In Progress', 'Resolved', 'Rejected', 'On Hold'];

    if (!ticketId || !status)
      return res.status(400).json({ success: false, message: 'ticketId and status required.' });
    if (!VALID.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status value.' });

    const complaints = readComplaints();
    const idx        = complaints.findIndex(c => c.ticketId === ticketId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Complaint not found.' });

    complaints[idx].status    = status;
    complaints[idx].updatedAt = new Date().toISOString();
    complaints[idx].statusHistory.push({
      status,
      timestamp: new Date().toISOString(),
      note:      note || `Status updated to ${status}`
    });

    writeComplaints(complaints);
    console.log(`🔄 ${ticketId} → ${status}`);
    return res.status(200).json({ success: true, message: `Status updated to "${status}"`, data: complaints[idx] });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// DELETE /api/complaint/:ticketId
const deleteComplaint = (req, res) => {
  try {
    let complaints = readComplaints();
    const idx      = complaints.findIndex(c => c.ticketId === req.params.ticketId);
    if (idx === -1) return res.status(404).json({ success: false, message: 'Complaint not found.' });

    if (complaints[idx].photoPath) {
      const filePath = path.join(__dirname, '../..', complaints[idx].photoPath);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    complaints.splice(idx, 1);
    writeComplaints(complaints);
    return res.status(200).json({ success: true, message: 'Complaint deleted.' });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// POST /api/classify
const classifyDescription = (req, res) => {
  try {
    const { description } = req.body;
    if (!description) return res.status(400).json({ success: false, message: 'Description required.' });
    const issueType = classifyIssueType(description);
    return res.status(200).json({ success: true, issueType });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Classification failed.' });
  }
};

module.exports = { submitComplaint, getComplaints, getComplaintById, updateStatus, deleteComplaint, classifyDescription };