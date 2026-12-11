const mongoose = require('mongoose');

const recipeSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Название рецепта обязательно'],
      trim: true,
      minlength: [2, 'Название должно содержать минимум 2 символа'],
    },
    dessertCategory: {
      type: String,
      required: [true, 'Категория десерта обязательна'],
      trim: true,
    },
    ingredients: {
      type: [String],
      required: [true, 'Ингредиенты обязательны'],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.map((item) => item.trim()).filter(Boolean).length >= 1,
        message: 'Укажите минимум один ингредиент',
      },
    },
    steps: {
      type: String,
      required: [true, 'Шаги приготовления обязательны'],
      trim: true,
      minlength: [10, 'Шаги приготовления должны содержать минимум 10 символов'],
    },
    prepMinutes: {
      type: Number,
      required: [true, 'Время приготовления обязательно'],
      min: [5, 'Время приготовления минимум 5 минут'],
      max: [1440, 'Время приготовления максимум 1440 минут'],
    },
    generatedByAI: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Recipe', recipeSchema);
