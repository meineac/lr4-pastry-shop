const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Имя пользователя обязательно'],
      trim: true,
      minlength: [2, 'Имя должно содержать минимум 2 символа'],
    },
    email: {
      type: String,
      required: [true, 'Email обязателен'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Некорректный формат email'],
    },
    passwordHash: {
      type: String,
      required: [
        function () {
          return !this.googleId;
        },
        'Пароль обязателен при регистрации без Google',
      ],
    },
    googleId: {
      type: String,
      sparse: true,
      unique: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('User', userSchema);
