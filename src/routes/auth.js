const express = require('express');
const crypto = require('crypto');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { readCollection, writeCollection } = require('../utils/store');
const { authenticateToken } = require('../middleware/auth');
const appEvents = require('../utils/events');

const router = express.Router();
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

router.post('/signup', async (req, res, next) => {
  try {
    const { username, email, password } = req.body || {};
    if (![username, email, password].every((v) => typeof v === 'string' && v.trim())) {
      return res.status(400).json({ message: 'username, email and password are required.' });
    }
    if (username.trim().length < 2 || username.trim().length > 40) {
      return res.status(400).json({ message: 'Username must be between 2 and 40 characters.' });
    }
    if (!emailPattern.test(email.trim())) return res.status(400).json({ message: 'Please provide a valid email address.' });
    if (password.length < 8) return res.status(400).json({ message: 'Password must contain at least 8 characters.' });

    const users = readCollection('users');
    const normalizedEmail = email.trim().toLowerCase();
    if (users.some((u) => u.email === normalizedEmail)) {
      return res.status(409).json({ message: 'An account with this email already exists.' });
    }
    const user = {
      id: crypto.randomUUID(),
      username: username.trim(),
      email: normalizedEmail,
      passwordHash: await bcrypt.hash(password, 12),
      role: 'user',
      createdAt: new Date().toISOString()
    };
    users.push(user);
    writeCollection('users', users);
    appEvents.emit('user:registered', { userId: user.id, email: user.email });
    return res.status(201).json({
      message: 'User registered successfully.',
      user: { id: user.id, username: user.username, email: user.email, role: user.role }
    });
  } catch (error) { next(error); }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const user = readCollection('users').find((u) => u.email === email.trim().toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const token = jwt.sign(
      { sub: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '1d' }
    );
    return res.json({
      message: 'Login successful.',
      token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role }
    });
  } catch (error) { next(error); }
});

router.get('/me', authenticateToken, (req, res) => res.json({ user: req.user }));

module.exports = router;
