const express = require('express');
const Order = require('../models/Order');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    return res.json(orders);
  } catch (err) {
    return next(err);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const payload = {
      customerName: req.body.customerName,
      userId: req.user._id,
      itemsDescription: req.body.itemsDescription,
      cakeConfig: req.body.cakeConfig,
      totalPrice:
        req.body.totalPrice !== undefined && req.body.totalPrice !== ''
          ? Number(req.body.totalPrice)
          : undefined,
      paymentStatus: req.body.paymentStatus || 'unpaid',
      orderStatus: req.body.orderStatus || 'ready',
      deliveryDate: req.body.deliveryDate,
    };

    const order = await Order.create(payload);
    return res.status(201).json(order);
  } catch (err) {
    return next(err);
  }
});

router.patch('/:id', async (req, res, next) => {
  try {
    const allowedFields = [
      'customerName',
      'itemsDescription',
      'cakeConfig',
      'totalPrice',
      'paymentStatus',
      'orderStatus',
      'deliveryDate',
    ];
    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          field === 'totalPrice' && req.body[field] !== '' ? Number(req.body[field]) : req.body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({ message: 'Не переданы поля для обновления заказа' });
    }

    const order = await Order.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true,
    });

    if (!order) {
      return res.status(404).json({ message: 'Заказ не найден' });
    }
    return res.json(order);
  } catch (err) {
    return next(err);
  }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);
    if (!order) {
      return res.status(404).json({ message: 'Заказ не найден' });
    }
    return res.json({ message: 'Заказ удалён', _id: order._id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
