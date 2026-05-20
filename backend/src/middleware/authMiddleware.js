const jwt = require('jsonwebtoken');
require('dotenv').config();

function authMiddleware(req, res, next) {
  // 1. Header'ı oku
  const authHeader = req.headers['authorization'];

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authorization token not found.',
    });
  }

  // 2. "Bearer <token>" → token kısmını ayır
  const token = authHeader.split(' ')[1];

  // 3. Doğrula
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // decoded → { id, email, iat, exp }

    // 4. Sonraki her route'da req.user.id kullanılabilir
    req.user = { id: decoded.id, email: decoded.email };
    next();
  } catch (err) {
    const message =
      err.name === 'TokenExpiredError'
        ? 'Token has expired, please log in again.'
        : 'Invalid token.';

    return res.status(401).json({ success: false, message });
  }
}

module.exports = authMiddleware;