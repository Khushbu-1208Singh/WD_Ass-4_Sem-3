const express = require('express');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const { readCollection } = require('../utils/store');
const router = express.Router();

router.get('/users', authenticateToken, authorizeRoles('admin'), (req, res) => {
  const users = readCollection('users').map(({ id, username, email, role, createdAt }) => ({ id, username, email, role, createdAt }));
  res.json(users);
});

module.exports = router;
