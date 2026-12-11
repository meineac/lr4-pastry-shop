const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const passport = require('passport');
const User = require('../models/User');
const { getJwtSecret } = require('../middleware/auth');
const { isGoogleConfigured } = require('../config/passport');

const router = express.Router();

function signToken(user) {
  return jwt.sign({ id: user._id.toString(), email: user.email }, getJwtSecret(), {
    expiresIn: '7d',
  });
}

function formatUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
  };
}

router.post('/register', async (req, res, next) => {
  try {
    const { name = '', email = '', password = '' } = req.body;
    const errors = {};

    if (!String(name).trim() || String(name).trim().length < 2) {
      errors.name = 'Имя должно содержать минимум 2 символа';
    }
    if (!String(email).trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim())) {
      errors.email = 'Введите корректный email';
    }
    if (!String(password) || String(password).length < 6) {
      errors.password = 'Пароль должен содержать минимум 6 символов';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Ошибка валидации данных регистрации', errors });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({
        message: 'Пользователь с таким email уже зарегистрирован',
        errors: { email: 'Этот email уже занят' },
      });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      passwordHash,
    });

    const token = signToken(user);
    return res.status(201).json({ token, user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.post('/login', async (req, res, next) => {
  try {
    const { email = '', password = '' } = req.body;
    const errors = {};

    if (!String(email).trim()) {
      errors.email = 'Введите email';
    }
    if (!String(password)) {
      errors.password = 'Введите пароль';
    }

    if (Object.keys(errors).length > 0) {
      return res.status(400).json({ message: 'Заполните email и пароль', errors });
    }

    const user = await User.findOne({ email: String(email).trim().toLowerCase() });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: 'Неверный email или пароль' });
    }

    const valid = await bcrypt.compare(String(password), user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Неверный email или пароль' });
    }

    const token = signToken(user);
    return res.json({ token, user: formatUser(user) });
  } catch (err) {
    return next(err);
  }
});

router.get('/me', async (req, res) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.json({ authenticated: false, user: null });
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    return res.json({ authenticated: false, user: null });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.id).select('-passwordHash');
    if (!user) {
      return res.status(401).json({ authenticated: false, user: null, message: 'Пользователь не найден' });
    }
    return res.json({ authenticated: true, user: formatUser(user) });
  } catch {
    return res.status(401).json({ authenticated: false, user: null, message: 'Токен недействителен' });
  }
});

router.get('/google/status', (req, res) => {
  res.json({ configured: isGoogleConfigured() });
});

router.get('/google', (req, res, next) => {
  if (!isGoogleConfigured()) {
    return res.status(503).json({
      message: 'Google OAuth не настроен. Укажите GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в server/.env',
    });
  }
  return passport.authenticate('google', { scope: ['profile', 'email'], session: false })(req, res, next);
});

router.get('/google/callback', (req, res, next) => {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  if (!isGoogleConfigured()) {
    return res.redirect(`${clientUrl}/auth?error=google_not_configured`);
  }

  return passport.authenticate(
    'google',
    { session: false, failureRedirect: `${clientUrl}/auth?error=google_failed` },
    (err, user) => {
      if (err || !user) {
        return res.redirect(`${clientUrl}/auth?error=google_failed`);
      }
      const token = signToken(user);
      return res.redirect(`${clientUrl}/auth?token=${encodeURIComponent(token)}`);
    }
  )(req, res, next);
});

module.exports = router;
