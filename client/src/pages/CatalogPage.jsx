import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import DessertCard from '../components/DessertCard';
import DessertForm from '../components/DessertForm';

const CATEGORIES = ['Торты', 'Пирожные', 'Эклеры', 'Макаронс', 'Выпечка'];

export default function CatalogPage() {
  const { isAuthenticated, token } = useAuth();
  const [desserts, setDesserts] = useState([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('date_desc');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingDessert, setEditingDessert] = useState(null);

  async function loadDesserts() {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (category) params.set('category', category);
      if (sort) params.set('sort', sort);

      const res = await fetch(`/api/desserts?${params.toString()}`);
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        throw new Error(data.message || 'Не удалось загрузить каталог');
      }
      setDesserts(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Ошибка загрузки каталога');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDesserts();
  }, [search, category, sort]);

  function handleStartCreate() {
    setEditingDessert(null);
    setShowForm(true);
  }

  function handleStartEdit(dessert) {
    setEditingDessert(dessert);
    setShowForm(true);
  }

  async function handleDelete(id) {
    if (!isAuthenticated) return;
    try {
      const res = await fetch(`/api/desserts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Ошибка удаления десерта');
      }
      setDesserts((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setError(err.message || 'Не удалось удалить десерт');
    }
  }

  function handleSaved() {
    setShowForm(false);
    setEditingDessert(null);
    loadDesserts();
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1>Каталог десертов</h1>
        {isAuthenticated && (
          <button type="button" className="btn btn-primary" onClick={() => handleStartCreate()}>
            Добавить десерт
          </button>
        )}
      </div>

      {isAuthenticated && showForm && (
        <DessertForm
          initialDessert={editingDessert}
          onSaved={() => handleSaved()}
          onCancel={() => {
            setShowForm(false);
            setEditingDessert(null);
          }}
        />
      )}

      <div className="toolbar">
        <input
          type="search"
          aria-label="Поиск десертов"
          placeholder="Поиск по названию или категории..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <select
          aria-label="Фильтр по категории"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
        >
          <option value="">Все категории</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>

        <select aria-label="Сортировка" value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="date_desc">Сначала новые</option>
          <option value="price_asc">Цена: по возрастанию</option>
          <option value="price_desc">Цена: по убыванию</option>
          <option value="name_asc">По названию (А–Я)</option>
        </select>
      </div>

      {error && <div className="alert-error">{error}</div>}

      {loading ? (
        <p className="muted-text">Загрузка каталога...</p>
      ) : desserts.length === 0 ? (
        <p className="muted-text">Десерты не найдены.</p>
      ) : (
        <div className="dessert-grid">
          {desserts.map((dessert) => (
            <DessertCard
              key={dessert._id}
              dessert={dessert}
              isAuthenticated={isAuthenticated}
              onEdit={handleStartEdit}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
