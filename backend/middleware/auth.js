const jwt = require('jsonwebtoken');
const User = require('../models/User');

const getCookie = (req, name) => {
  const cookies = req.headers.cookie?.split(';').map((cookie) => cookie.trim()) || [];
  const value = cookies.find((cookie) => cookie.startsWith(`${name}=`));
  if (!value) return null;
  try { return decodeURIComponent(value.slice(name.length + 1)); } catch { return null; }
};

// Protect routes — verify JWT token
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }
  if (!token) token = getCookie(req, 'mednexus_session');

  if (!token) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_SESSION_INVALID',
      message: 'Not authorized, no token provided',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    req.user = await User.findById(decoded.id);

    if (!req.user || req.user.isActive === false ||
        (decoded.version ?? 0) !== (req.user.tokenVersion || 0)) {
      return res.status(401).json({
        success: false,
        code: 'AUTH_SESSION_INVALID',
        message: 'Account is unavailable',
      });
    }

    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      code: 'AUTH_SESSION_INVALID',
      message: 'Not authorized, token invalid',
    });
  }
};

// Restrict to specific roles
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: req.user ? `Role '${req.user.role}' is not authorized to access this route` : 'Not authorized to access this route',
      });
    }
    next();
  };
};

module.exports = { protect, authorize };
