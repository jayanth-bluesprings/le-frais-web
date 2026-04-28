const jwt = require('jsonwebtoken');
const { config } = require('../config');

function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided', errorCode: 'NO_TOKEN' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired', errorCode: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ message: 'Invalid token', errorCode: 'INVALID_TOKEN' });
  }
}

function verifyAdmin(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'No token provided', errorCode: 'NO_TOKEN' });
  }
  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, config.jwt.secret);
    if (decoded.userType !== 'admin') {
      return res.status(403).json({ message: 'Admin access required', errorCode: 'FORBIDDEN' });
    }
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Token expired', errorCode: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ message: 'Invalid token', errorCode: 'INVALID_TOKEN' });
  }
}

function verifyAdminRole(...roles) {
  return (req, res, next) => {
    verifyAdmin(req, res, () => {
      if (roles.length > 0 && !roles.includes(req.user.role)) {
        return res.status(403).json({
          message: `This action requires role: ${roles.join(' or ')}`,
          errorCode: 'INSUFFICIENT_ROLE',
        });
      }
      next();
    });
  };
}

// Optional auth - sets req.user if token present, but doesn't require it
function optionalAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.split(' ')[1];
    try {
      req.user = jwt.verify(token, config.jwt.secret);
    } catch (_) {
      // ignore invalid token for optional auth
    }
  }
  next();
}

module.exports = { verifyToken, verifyAdmin, verifyAdminRole, optionalAuth };
