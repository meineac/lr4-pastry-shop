import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

function getDefaultDeliveryDate() {
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
  return tomorrow.toISOString().slice(0, 10);
}

export default function CatalogOrderForm({
  initialDessertId = '',
  onOrderCreated = () => {},
}) {
  const { token, user } = useAuth();
  const [desserts, setDesserts] = useState([]);
  const [loadingDesserts, setLoadingDesserts] = useState(true);
  const [form, setForm] = useState({
    customerName: user && user.name ? user.name : '',
    dessertId: initialDessertId,
    quantity: 1,
    deliveryDate: getDefaultDeliveryDate(),
  });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/desserts?sort=name_asc')
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        const list = Array.isArray(data) ? data : [];
        setDesserts(list);
        setForm((prev) => {
          const preferred =
            initialDessertId && list.some((d) => d._id === initialDessertId)
              ? initialDessertId
              : prev.dessertId && list.some((d) => d._id === prev.dessertId)
              ? prev.dessertId
              : list[0]
              ? list[0]._id
              : '';
          return { ...prev, dessertId: preferred };
        });
      })
      .catch(() => {
        if (active) setServerError('Не удалось загрузить список десертов из каталога');
      })
      .finally(() => {
        if (active) setLoadingDesserts(false);
      });
    return () => {
      active = false;
    };
  }, [initialDessertId]);

  const selectedDessert = desserts.find((d) => d._id === form.dessertId) || null;
  const qtyNumber = Math.max(1, Number(form.quantity) || 1);
  const totalPrice = selectedDessert ? Math.round(selectedDessert.price * qtyNumber) : 0;

  function validateField(field, state) {
    if (field === 'customerName' && String(state.customerName).trim().length < 2) {
      return 'Имя заказчика должно содержать минимум 2 символа';
    }
    if (field === 'dessertId' && !state.dessertId) {
      return 'Выберите десерт из каталога';
    }
    if (field === 'quantity') {
      const q = Number(state.quantity);
      if (!Number.isInteger(q) || q < 1 || q > 100) {
        return 'Количество должно быть целым числом от 1 до 100';
      }
    }
    if (field === 'deliveryDate') {
      if (!state.deliveryDate) return 'Выберите дату доставки';
      const chosen = new Date(`${state.deliveryDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (chosen < today) return 'Дата доставки не может быть в прошлом';
    }
    return '';
  }

  function handleChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) setErrors((prev) => ({ ...prev, [field]: '' }));
  }

  function handleBlur(field) {
    const msg = validateField(field, form);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setServerError('');

    const fields = ['customerName', 'dessertId', 'quantity', 'deliveryDate'];
    const nextErrors = {};
    for (const f of fields) {
      const msg = validateField(f, form);
      if (msg) nextErrors[f] = msg;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0 || !selectedDessert) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: form.customerName.trim(),
          itemsDescription: `Из каталога: ${selectedDessert.name} × ${qtyNumber} шт (${selectedDessert.price} ₽/шт)`,
          totalPrice,
          paymentStatus: 'unpaid',
          orderStatus: 'consultation',
          deliveryDate: new Date(`${form.deliveryDate}T12:00:00`).toISOString(),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) setErrors((prev) => ({ ...prev, ...data.errors }));
        setServerError(data.message || 'Ошибка оформления заказа');
        return;
      }
      onOrderCreated(data);
    } catch {
      setServerError('Не удалось сохранить заказ');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="cake-designer panel">
      <form className="form-vertical" onSubmit={handleSubmit} noValidate>
        <h2>Быстрый заказ десерта из каталога</h2>

        {serverError && <div className="alert-error">{serverError}</div>}

        <div className="form-group">
          <label htmlFor="cat-order-customer">Заказчик / организация</label>
          <input
            id="cat-order-customer"
            type="text"
            value={form.customerName}
            onChange={(e) => handleChange('customerName', e.target.value)}
            onBlur={() => handleBlur('customerName')}
          />
          {errors.customerName && <span className="field-error">{errors.customerName}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="cat-order-dessert">Десерт из каталога</label>
          <select
            id="cat-order-dessert"
            value={form.dessertId}
            disabled={loadingDesserts}
            onChange={(e) => handleChange('dessertId', e.target.value)}
            onBlur={() => handleBlur('dessertId')}
          >
            {desserts.map((item) => (
              <option key={item._id} value={item._id}>
                {item.name} ({item.price} ₽, {item.weightGrams} г)
              </option>
            ))}
          </select>
          {errors.dessertId && <span className="field-error">{errors.dessertId}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cat-order-qty">Количество (шт)</label>
            <input
              id="cat-order-qty"
              type="number"
              min="1"
              max="100"
              step="1"
              value={form.quantity}
              onChange={(e) => handleChange('quantity', e.target.value)}
              onBlur={() => handleBlur('quantity')}
            />
            {errors.quantity && <span className="field-error">{errors.quantity}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="cat-order-date">Дата доставки</label>
            <input
              id="cat-order-date"
              type="date"
              value={form.deliveryDate}
              onChange={(e) => handleChange('deliveryDate', e.target.value)}
              onBlur={() => handleBlur('deliveryDate')}
            />
            {errors.deliveryDate && <span className="field-error">{errors.deliveryDate}</span>}
          </div>
        </div>

        <button type="submit" className="btn btn-primary" disabled={submitting || !selectedDessert}>
          {submitting ? 'Оформление...' : `Оформить заказ (${totalPrice} ₽)`}
        </button>
      </form>

      <aside className="cake-summary">
        {selectedDessert ? (
          <>
            <img
              src={selectedDessert.imageUrl || '/images/default-cake.jpg'}
              alt={selectedDessert.name}
              className="cake-preview-img"
            />
            <h3>{selectedDessert.name}</h3>
            <ul className="summary-list">
              <li><strong>Категория:</strong> {selectedDessert.category}</li>
              <li><strong>Цена за шт:</strong> {selectedDessert.price} ₽</li>
              <li><strong>Количество:</strong> {qtyNumber} шт</li>
              <li><strong>Начальный статус:</strong> Консультация</li>
              <li><strong>Доставка:</strong> {form.deliveryDate || '—'}</li>
            </ul>
            <div className="summary-total">Итого: {totalPrice} ₽</div>
          </>
        ) : (
          <p className="muted-text">Загрузка позиций каталога...</p>
        )}
      </aside>
    </section>
  );
}
