import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const BASES = [
  { label: 'Ванильный бисквит', price: 300, image: '/images/default-cake.jpg' },
  { label: 'Шоколадный бисквит', price: 450, image: '/images/pastry.jpg' },
  { label: 'Медовые коржи', price: 400, image: '/images/default-cake.jpg' },
  { label: 'Фисташковый бисквит', price: 550, image: '/images/macarons.jpg' },
];

const FILLINGS = [
  { label: 'Малиновый конфи', price: 350 },
  { label: 'Карамельный мусс', price: 300 },
  { label: 'Клубничное кули', price: 320 },
  { label: 'Манго-маракуйя', price: 450 },
];

const CREAMS = ['Крем-чиз на сливках', 'Классический сливочный', 'Сметанный крем', 'Шоколадный ганаш'];

const PIPELINE_STEPS = [
  { key: 'consultation', label: '1. Консультация' },
  { key: 'design', label: '2. Дизайн' },
  { key: 'baking', label: '3. Приготовление' },
  { key: 'notification', label: '4. Уведомление' },
];

function getDefaultDeliveryDate() {
  const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  return tomorrow.toISOString().slice(0, 10);
}

function CakeDesigner({ defaultWeightKg = 2, onOrderCreated = () => {} }) {
  const { token, user } = useAuth();
  const [form, setForm] = useState({
    customerName: user && user.name ? user.name : '',
    base: BASES[0].label,
    filling: FILLINGS[0].label,
    cream: CREAMS[0],
    weightKg: defaultWeightKg,
    inscription: '',
    tasting: false,
    deliveryDate: getDefaultDeliveryDate(),
  });

  const [errors, setErrors] = useState({});
  const [focusedField, setFocusedField] = useState('');
  const [tastingHint, setTastingHint] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(-1);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const selectedBase = BASES.find((b) => b.label === form.base) || BASES[0];
  const selectedFilling = FILLINGS.find((f) => f.label === form.filling) || FILLINGS[0];
  const weightNumber = Math.max(0.5, Number(form.weightKg) || 0);
  const totalPrice = Math.round(
    selectedBase.price + selectedFilling.price + weightNumber * 1400 + (form.tasting ? 600 : 0)
  );

  function validateField(field, current) {
    if (field === 'customerName') {
      if (String(current.customerName).trim().length < 2) {
        return 'Имя заказчика должно содержать минимум 2 символа';
      }
    }
    if (field === 'weightKg') {
      const w = Number(current.weightKg);
      if (Number.isNaN(w) || w < 0.5 || w > 20) {
        return 'Укажите вес торта от 0.5 до 20 кг';
      }
    }
    if (field === 'inscription') {
      if (String(current.inscription).length > 80) {
        return 'Надпись не должна превышать 80 символов';
      }
    }
    if (field === 'deliveryDate') {
      if (!current.deliveryDate) {
        return 'Выберите дату доставки';
      }
      const chosen = new Date(`${current.deliveryDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (chosen < today) {
        return 'Дата доставки не может быть в прошлом';
      }
    }
    return '';
  }

  function onCakeDesign(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function onCustomization(action, field, value) {
    if (action === 'change') {
      setForm((prev) => ({ ...prev, [field]: value }));
      if (errors[field]) {
        setErrors((prev) => ({ ...prev, [field]: '' }));
      }
    } else if (action === 'focus') {
      setFocusedField(field);
    } else if (action === 'blur') {
      setFocusedField('');
      const msg = validateField(field, form);
      setErrors((prev) => ({ ...prev, [field]: msg }));
    }
  }

  function onDeliverySchedule(action, value) {
    if (action === 'change') {
      setForm((prev) => ({ ...prev, deliveryDate: value }));
      if (errors.deliveryDate) {
        setErrors((prev) => ({ ...prev, deliveryDate: '' }));
      }
    } else if (action === 'focus') {
      setFocusedField('deliveryDate');
    } else if (action === 'blur') {
      setFocusedField('');
      const msg = validateField('deliveryDate', { ...form, deliveryDate: value });
      setErrors((prev) => ({ ...prev, deliveryDate: msg }));
    }
  }

  function onTasting(action, value) {
    if (action === 'toggle') {
      setForm((prev) => ({ ...prev, tasting: Boolean(value) }));
    } else if (action === 'hover') {
      setTastingHint(Boolean(value));
    }
  }

  function waitStage(stepIndex) {
    return new Promise((resolve) => {
      setActiveStepIndex(stepIndex);
      setTimeout(resolve, 450);
    });
  }

  async function handleOrderSubmit(event, orderType) {
    event.preventDefault();
    setSubmitError('');

    const fields = ['customerName', 'weightKg', 'inscription', 'deliveryDate'];
    const nextErrors = {};
    for (const f of fields) {
      const msg = validateField(f, form);
      if (msg) nextErrors[f] = msg;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      for (let i = 0; i < PIPELINE_STEPS.length; i += 1) {
        await waitStage(i);
      }

      const itemsDescription = [
        `Индивидуальный торт (${orderType}):`,
        `${form.weightKg} кг,`,
        `${form.base},`,
        `${form.filling},`,
        `${form.cream}`,
        form.inscription.trim() ? `— надпись: «${form.inscription.trim()}»` : '',
        form.tasting ? '(с дегустацией)' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          customerName: form.customerName.trim(),
          itemsDescription,
          cakeConfig: {
            base: form.base,
            filling: form.filling,
            cream: form.cream,
            weightKg: Number(form.weightKg),
            inscription: form.inscription.trim(),
            tasting: Boolean(form.tasting),
          },
          totalPrice,
          paymentStatus: 'unpaid',
          orderStatus: 'consultation',
          deliveryDate: new Date(`${form.deliveryDate}T12:00:00`).toISOString(),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) setErrors((prev) => ({ ...prev, ...data.errors }));
        setSubmitError(data.message || 'Ошибка оформления заказа');
        return;
      }

      setActiveStepIndex(-1);
      onOrderCreated(data);
    } catch {
      setSubmitError('Не удалось сохранить заказ');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="cake-designer panel">
      <form className="form-vertical" onSubmit={(e) => handleOrderSubmit(e, 'конструктор')} noValidate>
        <h2>Конструктор индивидуального торта</h2>

        {submitError && <div className="alert-error">{submitError}</div>}

        <div className="form-group">
          <label htmlFor="cake-customer">Заказчик / организация</label>
          <input
            id="cake-customer"
            type="text"
            value={form.customerName}
            onChange={(e) => onCustomization('change', 'customerName', e.target.value)}
            onFocus={() => onCustomization('focus', 'customerName')}
            onBlur={() => onCustomization('blur', 'customerName')}
          />
          {errors.customerName && <span className="field-error">{errors.customerName}</span>}
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cake-base">Основа</label>
            <select
              id="cake-base"
              value={form.base}
              onChange={(e) => onCakeDesign('base', e.target.value)}
            >
              {BASES.map((b) => (
                <option key={b.label} value={b.label}>
                  {b.label} (+{b.price} ₽)
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="cake-filling">Начинка</label>
            <select
              id="cake-filling"
              value={form.filling}
              onChange={(e) => onCakeDesign('filling', e.target.value)}
            >
              {FILLINGS.map((f) => (
                <option key={f.label} value={f.label}>
                  {f.label} (+{f.price} ₽)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row">
          <div className="form-group">
            <label htmlFor="cake-cream">Крем</label>
            <select
              id="cake-cream"
              value={form.cream}
              onChange={(e) => onCakeDesign('cream', e.target.value)}
            >
              {CREAMS.map((cream) => (
                <option key={cream} value={cream}>
                  {cream}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="cake-weight">Вес (кг)</label>
            <input
              id="cake-weight"
              type="number"
              min="0.5"
              max="20"
              step="0.5"
              value={form.weightKg}
              onChange={(e) => onCakeDesign('weightKg', e.target.value)}
              onBlur={() => onCustomization('blur', 'weightKg')}
            />
            {errors.weightKg && <span className="field-error">{errors.weightKg}</span>}
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="cake-inscription">Надпись на торте (до 80 символов)</label>
          <input
            id="cake-inscription"
            type="text"
            maxLength={90}
            value={form.inscription}
            placeholder="Например: С юбилеем!"
            onChange={(e) => onCustomization('change', 'inscription', e.target.value)}
            onFocus={() => onCustomization('focus', 'inscription')}
            onBlur={() => onCustomization('blur', 'inscription')}
          />
          {focusedField === 'inscription' && (
            <span className="field-hint">
              Осталось символов: {Math.max(0, 80 - form.inscription.length)}
            </span>
          )}
          {errors.inscription && <span className="field-error">{errors.inscription}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="cake-delivery">Дата доставки</label>
          <input
            id="cake-delivery"
            type="date"
            value={form.deliveryDate}
            onChange={(e) => onDeliverySchedule('change', e.target.value)}
            onFocus={() => onDeliverySchedule('focus', form.deliveryDate)}
            onBlur={() => onDeliverySchedule('blur', form.deliveryDate)}
          />
          {focusedField === 'deliveryDate' && (
            <span className="field-hint">Рекомендуем планировать доставку не менее чем за 1 день</span>
          )}
          {errors.deliveryDate && <span className="field-error">{errors.deliveryDate}</span>}
        </div>

        <div
          className="form-checkbox"
          onMouseEnter={() => onTasting('hover', true)}
          onMouseLeave={() => onTasting('hover', false)}
        >
          <label>
            <input
              type="checkbox"
              checked={form.tasting}
              onChange={(e) => onTasting('toggle', e.target.checked)}
            />
            Включить дегустационный сет (+600 ₽)
          </label>
          {tastingHint && (
            <span className="field-hint">
              Дегустационный набор включает 4 мини-образца начинок перед выпечкой основного торта.
            </span>
          )}
        </div>

        {activeStepIndex >= 0 && (
          <div className="pipeline-steps" aria-live="polite">
            {PIPELINE_STEPS.map((step, index) => (
              <span
                key={step.key}
                className={
                  index < activeStepIndex
                    ? 'step-pill done'
                    : index === activeStepIndex
                    ? 'step-pill active'
                    : 'step-pill'
                }
              >
                {step.label}
              </span>
            ))}
          </div>
        )}

        <button type="submit" className="btn btn-primary" disabled={submitting}>
          {submitting ? 'Оформление заказа...' : `Оформить заказ (${totalPrice} ₽)`}
        </button>
      </form>

      <aside className="cake-summary">
        <img src={selectedBase.image} alt={form.base} className="cake-preview-img" />
        <h3>Сводка конфигурации</h3>
        <ul className="summary-list">
          <li><strong>Основа:</strong> {form.base}</li>
          <li><strong>Начинка:</strong> {form.filling}</li>
          <li><strong>Крем:</strong> {form.cream}</li>
          <li><strong>Вес:</strong> {form.weightKg} кг</li>
          <li><strong>Надпись:</strong> {form.inscription.trim() || 'без надписи'}</li>
          <li><strong>Дегустация:</strong> {form.tasting ? 'да (+600 ₽)' : 'нет'}</li>
          <li><strong>Доставка:</strong> {form.deliveryDate || '—'}</li>
        </ul>
        <div className="summary-total">Итого к расчёту: {totalPrice} ₽</div>
      </aside>
    </section>
  );
}

export default CakeDesigner;
