const jwt = require('jsonwebtoken');
const User = require('../models/User');

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_bakery_jwt_secret';
}

async function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: 'Требуется авторизация (отсутствует токен)' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ message: 'Требуется авторизация (пустой токен)' });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ message: 'Пользователь не найден или сессия устарела' });
    }

    req.user = user;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Недействительный или просроченный токен' });
  }
}

module.exports = authMiddleware;
module.exports.getJwtSecret = getJwtSecret;
