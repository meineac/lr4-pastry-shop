const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const fs = require('fs');
const passport = require('passport');
const multer = require('multer');

const { configurePassport } = require('./config/passport');
const authRoutes = require('./routes/auth');
const dessertRoutes = require('./routes/desserts');
const orderRoutes = require('./routes/orders');
const recipeRoutes = require('./routes/recipes');
const uploadRoutes = require('./routes/upload');
const aiRoutes = require('./routes/ai');

const app = express();
const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/bakery';
const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const uploadsDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

app.use(
  cors({
    origin: CLIENT_URL,
    credentials: true,
  })
);
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

app.use(passport.initialize());
configurePassport();

app.get('/api/health', (req, res) => {
  res.json({ ok: true, dbState: mongoose.connection.readyState });
});

app.use('/api/auth', authRoutes);
app.use('/api/desserts', dessertRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/ai', aiRoutes);

app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Файл слишком большой (максимум 5 МБ)'
        : `Ошибка загрузки файла: ${err.message}`;
    return res.status(400).json({ message });
  }

  if (err.name === 'ValidationError') {
    const errors = {};
    for (const [field, detail] of Object.entries(err.errors || {})) {
      errors[field] = detail.message;
    }
    return res.status(400).json({
      message: 'Ошибка валидации данных',
      errors,
    });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Некорректный идентификатор записи' });
  }

  if (err.code === 11000) {
    return res.status(400).json({ message: 'Запись с такими уникальными данными уже существует' });
  }

  const status = err.status || 500;
  return res.status(status).json({
    message: err.message || 'Внутренняя ошибка сервера',
  });
});

async function start() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log(`MongoDB подключена: ${MONGO_URI}`);
    app.listen(PORT, () => {
      console.log(`Сервер кондитерской запущен на http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Ошибка запуска сервера:', err.message);
    process.exit(1);
  }
}

start();
