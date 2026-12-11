const express = require('express');
const Recipe = require('../models/Recipe');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeIngredients(raw) {
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item).trim()).filter(Boolean);
  }
  if (typeof raw === 'string') {
    return raw
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

router.get('/', async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const filter = {};
    if (String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ title: regex }, { dessertCategory: regex }, { ingredients: regex }];
    }
    const recipes = await Recipe.find(filter).sort({ createdAt: -1 });
    return res.json(recipes);
  } catch (err) {
    return next(err);
  }
});

router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const recipe = await Recipe.create({
      title: req.body.title,
      dessertCategory: req.body.dessertCategory,
      ingredients: normalizeIngredients(req.body.ingredients),
      steps: req.body.steps,
      prepMinutes:
        req.body.prepMinutes !== undefined && req.body.prepMinutes !== ''
          ? Number(req.body.prepMinutes)
          : undefined,
      generatedByAI: Boolean(req.body.generatedByAI),
    });
    return res.status(201).json(recipe);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const recipe = await Recipe.findByIdAndDelete(req.params.id);
    if (!recipe) {
      return res.status(404).json({ message: 'Рецепт не найден' });
    }
    return res.json({ message: 'Рецепт удалён', _id: recipe._id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
