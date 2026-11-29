const jwt = require('jsonwebtoken');
const { readCollection } = require('../utils/store');

function authenticateToken(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ message: 'No token provided. Use Authorization: Bearer <token>.' });
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    const user = readCollection('users').find((item) => item.id === payload.sub);
    if (!user) return res.status(401).json({ message: 'User account no longer exists.' });
    req.user = { id: user.id, username: user.username, email: user.email, role: user.role };
    next();
  } catch (error) {
    return res.status(401).json({ message: error.name === 'TokenExpiredError' ? 'Token has expired.' : 'Invalid token.' });
  }
}

function authorizeRoles(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: 'Forbidden: insufficient permissions.' });
    }
    next();
  };
}

module.exports = { authenticateToken, authorizeRoles };
