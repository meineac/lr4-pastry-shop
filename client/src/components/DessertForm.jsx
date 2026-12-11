import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

const CATEGORIES = ['Торты', 'Пирожные', 'Эклеры', 'Макаронс', 'Выпечка'];

function createInitialState(initialDessert) {
  if (!initialDessert) {
    return {
      name: '',
      category: 'Торты',
      price: '',
      weightGrams: '',
      description: '',
      ingredientsText: '',
      imageUrl: '/images/default-cake.jpg',
      inStock: true,
    };
  }
  return {
    name: initialDessert.name || '',
    category: initialDessert.category || 'Торты',
    price: initialDessert.price ?? '',
    weightGrams: initialDessert.weightGrams ?? '',
    description: initialDessert.description || '',
    ingredientsText: Array.isArray(initialDessert.ingredients)
      ? initialDessert.ingredients.join(', ')
      : '',
    imageUrl: initialDessert.imageUrl || '/images/default-cake.jpg',
    inStock: initialDessert.inStock !== undefined ? Boolean(initialDessert.inStock) : true,
  };
}

export default function DessertForm({
  initialDessert = null,
  onSaved = () => {},
  onCancel = () => {},
}) {
  const { token } = useAuth();
  const [form, setForm] = useState(() => createInitialState(initialDessert));
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');

  useEffect(() => {
    setForm(createInitialState(initialDessert));
    setErrors({});
    setServerError('');
    setUploadProgress(0);
    setUploadError('');
  }, [initialDessert]);

  function validateField(field, state) {
    const val = state[field];
    if (field === 'name') {
      const trimmed = String(val).trim();
      if (trimmed.length < 2) return 'Название должно содержать минимум 2 символа';
      if (trimmed.length > 100) return 'Название не должно превышать 100 символов';
    }
    if (field === 'category' && !CATEGORIES.includes(val)) {
      return 'Выберите категорию из списка';
    }
    if (field === 'price') {
      const num = Number(val);
      if (!val || Number.isNaN(num) || num < 1) return 'Цена должна быть не менее 1 ₽';
    }
    if (field === 'weightGrams') {
      const num = Number(val);
      if (!val || Number.isNaN(num) || num < 20) return 'Вес должен быть не менее 20 г';
    }
    if (field === 'description') {
      if (String(val).trim().length < 10) return 'Описание должно содержать минимум 10 символов';
    }
    if (field === 'ingredientsText') {
      const items = String(val)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (items.length < 1) return 'Укажите минимум один ингредиент через запятую';
    }
    return '';
  }

  function validateAll(state) {
    const fields = ['name', 'category', 'price', 'weightGrams', 'description', 'ingredientsText'];
    const nextErrors = {};
    for (const f of fields) {
      const msg = validateField(f, state);
      if (msg) nextErrors[f] = msg;
    }
    return nextErrors;
  }

  function handleFieldChange(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  }

  function handleFieldBlur(field) {
    const msg = validateField(field, form);
    setErrors((prev) => ({ ...prev, [field]: msg }));
  }

  function handleFileChange(event) {
    const file = event.target.files && event.target.files[0];
    if (!file) return;

    setUploadError('');
    setUploadProgress(0);
    setUploading(true);

    const formData = new FormData();
    formData.append('image', file);

    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/upload', true);
    if (token) {
      xhr.setRequestHeader('Authorization', `Bearer ${token}`);
    }

    xhr.upload.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) {
        const percent = Math.round((progressEvent.loaded / progressEvent.total) * 100);
        setUploadProgress(percent);
      }
    };

    xhr.onload = () => {
      setUploading(false);
      try {
        const data = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300 && data.imageUrl) {
          setUploadProgress(100);
          setForm((prev) => ({ ...prev, imageUrl: data.imageUrl }));
        } else {
          setUploadError(data.message || 'Не удалось загрузить файл');
        }
      } catch {
        setUploadError('Некорректный ответ сервера при загрузке файла');
      }
    };

    xhr.onerror = () => {
      setUploading(false);
      setUploadError('Сетевая ошибка при загрузке изображения');
    };

    xhr.send(formData);
  }

  async function handleSubmit(event, mode) {
    event.preventDefault();
    setServerError('');
    const nextErrors = validateAll(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const payload = {
        name: form.name.trim(),
        category: form.category,
        price: Number(form.price),
        weightGrams: Number(form.weightGrams),
        description: form.description.trim(),
        ingredients: form.ingredientsText
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean),
        imageUrl: form.imageUrl.trim() || '/images/default-cake.jpg',
        inStock: Boolean(form.inStock),
      };

      const url = mode === 'edit' && initialDessert ? `/api/desserts/${initialDessert._id}` : '/api/desserts';
      const method = mode === 'edit' && initialDessert ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) {
          setErrors((prev) => ({ ...prev, ...data.errors }));
        }
        setServerError(data.message || 'Ошибка сохранения десерта');
        return;
      }

      onSaved(data);
    } catch {
      setServerError('Не удалось связаться с сервером');
    } finally {
      setSubmitting(false);
    }
  }

  const mode = initialDessert ? 'edit' : 'create';

  return (
    <form className="panel form-vertical" onSubmit={(e) => handleSubmit(e, mode)} noValidate>
      <h3>{initialDessert ? `Редактировать десерт: ${initialDessert.name}` : 'Новый десерт'}</h3>

      {serverError && <div className="alert-error">{serverError}</div>}

      <div className="form-group">
        <label htmlFor="dessert-name">Название</label>
        <input
          id="dessert-name"
          type="text"
          value={form.name}
          onChange={(e) => handleFieldChange('name', e.target.value)}
          onBlur={() => handleFieldBlur('name')}
        />
        {errors.name && <span className="field-error">{errors.name}</span>}
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="dessert-category">Категория</label>
          <select
            id="dessert-category"
            value={form.category}
            onChange={(e) => handleFieldChange('category', e.target.value)}
            onBlur={() => handleFieldBlur('category')}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
          {errors.category && <span className="field-error">{errors.category}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="dessert-price">Цена (₽)</label>
          <input
            id="dessert-price"
            type="number"
            min="1"
            value={form.price}
            onChange={(e) => handleFieldChange('price', e.target.value)}
            onBlur={() => handleFieldBlur('price')}
          />
          {errors.price && <span className="field-error">{errors.price}</span>}
        </div>

        <div className="form-group">
          <label htmlFor="dessert-weight">Вес (г)</label>
          <input
            id="dessert-weight"
            type="number"
            min="20"
            value={form.weightGrams}
            onChange={(e) => handleFieldChange('weightGrams', e.target.value)}
            onBlur={() => handleFieldBlur('weightGrams')}
          />
          {errors.weightGrams && <span className="field-error">{errors.weightGrams}</span>}
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="dessert-desc">Описание</label>
        <textarea
          id="dessert-desc"
          rows="3"
          value={form.description}
          onChange={(e) => handleFieldChange('description', e.target.value)}
          onBlur={() => handleFieldBlur('description')}
        />
        {errors.description && <span className="field-error">{errors.description}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="dessert-ingredients">Ингредиенты (через запятую)</label>
        <input
          id="dessert-ingredients"
          type="text"
          value={form.ingredientsText}
          placeholder="Сливки 33%, Мука, Малиновое пюре"
          onChange={(e) => handleFieldChange('ingredientsText', e.target.value)}
          onBlur={() => handleFieldBlur('ingredientsText')}
        />
        {errors.ingredientsText && <span className="field-error">{errors.ingredientsText}</span>}
      </div>

      <div className="form-group">
        <label htmlFor="dessert-photo">Фото десерта (XMLHttpRequest загрузка)</label>
        <input id="dessert-photo" type="file" accept="image/*" onChange={handleFileChange} />
        {(uploading || uploadProgress > 0) && (
          <div className="upload-progress">
            <progress value={uploadProgress} max="100" />
            <span>{uploadProgress}%</span>
          </div>
        )}
        {uploadError && <span className="field-error">{uploadError}</span>}
        {form.imageUrl && (
          <div className="upload-preview">
            <img src={form.imageUrl} alt="Предпросмотр десерта" />
            <span className="muted-text">{form.imageUrl}</span>
          </div>
        )}
      </div>

      <div className="form-checkbox">
        <label>
          <input
            type="checkbox"
            checked={form.inStock}
            onChange={(e) => handleFieldChange('inStock', e.target.checked)}
          />
          В наличии на витрине
        </label>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={submitting || uploading}>
          {submitting ? 'Сохранение...' : initialDessert ? 'Сохранить изменения' : 'Добавить десерт'}
        </button>
        <button type="button" className="btn btn-secondary" onClick={() => onCancel()}>
          Отмена
        </button>
      </div>
    </form>
  );
}
