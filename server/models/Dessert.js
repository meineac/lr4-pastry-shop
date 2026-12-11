const mongoose = require('mongoose');

const DESSERT_CATEGORIES = ['Торты', 'Пирожные', 'Эклеры', 'Макаронс', 'Выпечка'];

const dessertSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Название десерта обязательно'],
      trim: true,
      minlength: [2, 'Название должно содержать минимум 2 символа'],
      maxlength: [100, 'Название не должно превышать 100 символов'],
    },
    category: {
      type: String,
      required: [true, 'Категория обязательна'],
      enum: {
        values: DESSERT_CATEGORIES,
        message: 'Допустимые категории: Торты, Пирожные, Эклеры, Макаронс, Выпечка',
      },
    },
    price: {
      type: Number,
      required: [true, 'Цена обязательна'],
      min: [1, 'Цена должна быть не менее 1 ₽'],
    },
    weightGrams: {
      type: Number,
      required: [true, 'Вес обязателен'],
      min: [20, 'Вес должен быть не менее 20 г'],
    },
    description: {
      type: String,
      required: [true, 'Описание обязательно'],
      trim: true,
      minlength: [10, 'Описание должно содержать минимум 10 символов'],
    },
    ingredients: {
      type: [String],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.map((item) => item.trim()).filter(Boolean).length >= 1,
        message: 'Укажите минимум один ингредиент',
      },
    },
    imageUrl: {
      type: String,
      default: '/images/default-cake.jpg',
      trim: true,
    },
    inStock: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Dessert', dessertSchema);
module.exports.DESSERT_CATEGORIES = DESSERT_CATEGORIES;
