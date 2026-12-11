const mongoose = require('mongoose');

const PAYMENT_STATUSES = ['unpaid', 'paid'];
const ORDER_STATUSES = ['consultation', 'design', 'baking', 'ready', 'delivered'];

const orderSchema = new mongoose.Schema(
  {
    customerName: {
      type: String,
      required: [true, 'Имя заказчика обязательно'],
      trim: true,
      minlength: [2, 'Имя заказчика должно содержать минимум 2 символа'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    itemsDescription: {
      type: String,
      required: [true, 'Описание заказа обязательно'],
      trim: true,
    },
    cakeConfig: {
      base: { type: String, trim: true },
      filling: { type: String, trim: true },
      cream: { type: String, trim: true },
      weightKg: { type: Number, min: [0.5, 'Минимальный вес торта 0.5 кг'] },
      inscription: { type: String, trim: true, maxlength: [80, 'Надпись не длиннее 80 символов'] },
      tasting: { type: Boolean, default: false },
    },
    totalPrice: {
      type: Number,
      required: [true, 'Итоговая сумма обязательна'],
      min: [1, 'Сумма заказа должна быть не менее 1 ₽'],
    },
    paymentStatus: {
      type: String,
      enum: {
        values: PAYMENT_STATUSES,
        message: 'Статус оплаты должен быть unpaid или paid',
      },
      default: 'unpaid',
    },
    orderStatus: {
      type: String,
      enum: {
        values: ORDER_STATUSES,
        message: 'Недопустимый статус заказа',
      },
      default: 'ready',
    },
    deliveryDate: {
      type: Date,
      required: [true, 'Дата доставки обязательна'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
module.exports.PAYMENT_STATUSES = PAYMENT_STATUSES;
module.exports.ORDER_STATUSES = ORDER_STATUSES;
