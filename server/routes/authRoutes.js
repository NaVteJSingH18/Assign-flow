const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');

const User = require('../models/User');
const ClassModel = require('../models/Class');
const { verifyToken } = require('../middleware/auth');

const router = express.Router();

// Helper to sign a JWT containing user ID and role
function signToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured on the server');
  }

  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
}

// Helper to format user data safely (never includes passwordHash)
function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    class: user.class || null,
  };
}

/**
 * GET /api/auth/classes
 * Public endpoint returning all classes so students can select one during registration.
 */
router.get('/classes', async (req, res) => {
  try {
    const classes = await ClassModel.find().select('_id name').sort({ name: 1 });
    res.json({ classes });
  } catch (error) {
    res.status(500).json({ message: 'Failed to load classes' });
  }
});

/**
 * POST /api/auth/register
 * Self-registration for students only.
 * Expects: { name, email, password, classId }
 */
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, classId } = req.body;

    // Validate required fields
    if (!name || !name.trim()) {
      return res.status(400).json({ message: 'Name is required' });
    }
    if (!email || !email.trim()) {
      return res.status(400).json({ message: 'Email is required' });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (!password || password.length < 6) {
      return res
        .status(400)
        .json({ message: 'Password must be at least 6 characters long' });
    }
    if (!classId || !mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({ message: 'Please select a valid class' });
    }

    const normalizedEmail = email.toLowerCase().trim();

    // Check for duplicate email
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: 'An account with this email already exists' });
    }

    // Verify selected class exists
    const selectedClass = await ClassModel.findById(classId);
    if (!selectedClass) {
      return res.status(400).json({ message: 'Selected class does not exist' });
    }

    // Hash password with bcrypt
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);

    // Always force role to 'student' on public self-registration
    const student = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'student',
      class: selectedClass._id,
    });

    await student.populate('class', 'name');
    const token = signToken(student);

    res.status(201).json({
      message: 'Student registered successfully',
      token,
      user: formatUser(student),
    });
  } catch (error) {
    res.status(500).json({ message: 'Registration failed: ' + error.message });
  }
});

/**
 * POST /api/auth/login
 * Authenticates student, teacher, or admin and returns a JWT token.
 * Expects: { email, password }
 */
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !email.trim() || !password) {
      return res
        .status(400)
        .json({ message: 'Email and password are required' });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: normalizedEmail }).populate(
      'class',
      'name'
    );

    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    const token = signToken(user);

    res.json({
      message: 'Login successful',
      token,
      user: formatUser(user),
    });
  } catch (error) {
    res.status(500).json({ message: 'Login failed: ' + error.message });
  }
});

/**
 * GET /api/auth/me
 * Returns the currently logged-in user's details using the Bearer token.
 */
router.get('/me', verifyToken, (req, res) => {
  res.json({ user: formatUser(req.user) });
});

module.exports = router;
