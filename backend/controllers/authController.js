/**
 * Auth Controller
 * Handles user and department registration, login, profile
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const USERS_FILE = path.join(__dirname, '../data/users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'municipal-resolver-secret-key-2024';

function readUsers() {
  try { return JSON.parse(fs.readFileSync(USERS_FILE, 'utf-8')); }
  catch { return []; }
}
function writeUsers(data) { fs.writeFileSync(USERS_FILE, JSON.stringify(data, null, 2)); }

function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email, role: user.role, department: user.department || null },
    JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const { name, email, password, role = 'user' } = req.body;

    if (!name || !email || !password)
      return res.status(400).json({ success: false, message: 'Name, email, and password are required.' });

    if (password.length < 6)
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });

    const users = readUsers();
    if (users.find(u => u.email.toLowerCase() === email.toLowerCase()))
      return res.status(409).json({ success: false, message: 'Email already registered.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const newUser = {
      id: 'usr-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
      name,
      email: email.toLowerCase(),
      password: hashedPassword,
      role, // 'user' or 'department'
      department: role === 'department' ? req.body.department : null,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeUsers(users);

    const token = generateToken(newUser);
    const { password: _, ...userWithoutPassword } = newUser;

    console.log(`✅ Registered: ${newUser.email} | Role: ${newUser.role}`);
    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      token,
      user: userWithoutPassword
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password)
      return res.status(400).json({ success: false, message: 'Email and password are required.' });

    const users = readUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (!user)
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch)
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });

    const token = generateToken(user);
    const { password: _, ...userWithoutPassword } = user;

    console.log(`🔐 Login: ${user.email} | Role: ${user.role}`);
    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: userWithoutPassword
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// GET /api/auth/me
const getProfile = (req, res) => {
  try {
    const users = readUsers();
    const user = users.find(u => u.id === req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });

    const { password: _, ...userWithoutPassword } = user;
    return res.status(200).json({ success: true, user: userWithoutPassword });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
};

// Seed default department accounts if none exist
function seedDepartments() {
  const users = readUsers();
  const deptNames = [
    'Sanitation Department',
    'Water Department',
    'Electricity Department',
    'Public Works Department',
    'Parks & Recreation',
    'Public Safety',
    'Municipal Services',
    'General Municipal Services'
  ];

  let added = 0;
  for (const dept of deptNames) {
    const email = dept.toLowerCase().replace(/[^a-z]/g, '') + '@municipal.demo';
    if (!users.find(u => u.email === email)) {
      const hashedPassword = bcrypt.hashSync('dept123', 10);
      users.push({
        id: 'dept-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4),
        name: dept,
        email,
        password: hashedPassword,
        role: 'department',
        department: dept,
        createdAt: new Date().toISOString()
      });
      added++;
    }
  }
  if (added > 0) writeUsers(users);
  console.log(`🏢 Seeded ${added} department accounts`);
}

module.exports = { register, login, getProfile, seedDepartments, JWT_SECRET };

