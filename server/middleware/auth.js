const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Verifies the JWT sent in the "Authorization: Bearer <token>" header.
 * Attaches the authenticated user (without passwordHash) to req.user.
 */
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization token is required' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.id)
      .select('-passwordHash')
      .populate('class', 'name');

    if (!user) {
      return res.status(401).json({ message: 'User account no longer exists' });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}

/**
 * Restricts route access to users whose role is in the allowed list.
 * Must be used after verifyToken.
 */
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        message: 'Access denied: you do not have permission for this action',
      });
    }

    next();
  };
}

module.exports = { verifyToken, requireRole };
