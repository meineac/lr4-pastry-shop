const express = require('express');
const Dessert = require('../models/Dessert');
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
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return [];
}

router.get('/', async (req, res, next) => {
  try {
    const { search = '', category = '', sort = 'date_desc' } = req.query;
    const filter = {};

    if (String(category).trim()) {
      filter.category = String(category).trim();
    }

    if (String(search).trim()) {
      const regex = new RegExp(escapeRegex(String(search).trim()), 'i');
      filter.$or = [{ name: regex }, { category: regex }];
    }

    const sortMap = {
      price_asc: { price: 1 },
      price_desc: { price: -1 },
      date_desc: { createdAt: -1 },
      name_asc: { name: 1 },
    };
    const sortOption = sortMap[sort] || sortMap.date_desc;

    const desserts = await Dessert.find(filter).sort(sortOption);
    return res.json(desserts);
  } catch (err) {
    return next(err);
  }
});

router.get('/:id', async (req, res, next) => {
  try {
    const dessert = await Dessert.findById(req.params.id);
    if (!dessert) {
      return res.status(404).json({ message: 'Десерт не найден' });
    }
    return res.json(dessert);
  } catch (err) {
    return next(err);
  }
});

router.post('/', authMiddleware, async (req, res, next) => {
  try {
    const payload = {
      name: req.body.name,
      category: req.body.category,
      price: req.body.price !== undefined && req.body.price !== '' ? Number(req.body.price) : undefined,
      weightGrams:
        req.body.weightGrams !== undefined && req.body.weightGrams !== ''
          ? Number(req.body.weightGrams)
          : undefined,
      description: req.body.description,
      ingredients: normalizeIngredients(req.body.ingredients),
      imageUrl: req.body.imageUrl ? String(req.body.imageUrl).trim() : '/images/default-cake.jpg',
      inStock: req.body.inStock !== undefined ? Boolean(req.body.inStock) : true,
    };

    const dessert = await Dessert.create(payload);
    return res.status(201).json(dessert);
  } catch (err) {
    return next(err);
  }
});

router.put('/:id', authMiddleware, async (req, res, next) => {
  try {
    const updates = {
      name: req.body.name,
      category: req.body.category,
      price: req.body.price !== undefined && req.body.price !== '' ? Number(req.body.price) : undefined,
      weightGrams:
        req.body.weightGrams !== undefined && req.body.weightGrams !== ''
          ? Number(req.body.weightGrams)
          : undefined,
      description: req.body.description,
      ingredients: normalizeIngredients(req.body.ingredients),
      imageUrl: req.body.imageUrl ? String(req.body.imageUrl).trim() : '/images/default-cake.jpg',
      inStock: req.body.inStock !== undefined ? Boolean(req.body.inStock) : true,
    };

    const dessert = await Dessert.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!dessert) {
      return res.status(404).json({ message: 'Десерт не найден' });
    }
    return res.json(dessert);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', authMiddleware, async (req, res, next) => {
  try {
    const dessert = await Dessert.findByIdAndDelete(req.params.id);
    if (!dessert) {
      return res.status(404).json({ message: 'Десерт не найден' });
    }
    return res.json({ message: 'Десерт удалён', _id: dessert._id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
