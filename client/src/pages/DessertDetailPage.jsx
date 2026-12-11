import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatDualDate } from '../utils/dateFormat';
import DessertForm from '../components/DessertForm';

export default function DessertDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, token } = useAuth();
  const [dessert, setDessert] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadOne() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(`/api/desserts/${id}`);
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.message || 'Десерт не найден');
        }
        if (active) setDessert(data);
      } catch (err) {
        if (active) setError(err.message || 'Ошибка загрузки карточки');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadOne();
    return () => {
      active = false;
    };
  }, [id]);

  async function handleDelete() {
    if (!isAuthenticated || !dessert) return;
    try {
      const res = await fetch(`/api/desserts/${dessert._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || 'Не удалось удалить десерт');
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'Ошибка удаления');
    }
  }

  if (loading) return <p className="muted-text">Загрузка карточки десерта...</p>;
  if (error) {
    return (
      <div className="page-stack">
        <div className="alert-error">{error}</div>
        <Link to="/" className="btn btn-secondary">
          Вернуться в каталог
        </Link>
      </div>
    );
  }
  if (!dessert) return null;

  const created = formatDualDate(dessert.createdAt);
  const updated = formatDualDate(dessert.updatedAt);

  return (
    <div className="page-stack">
      <div className="page-header">
        <Link to="/" className="btn btn-secondary">
          Назад в каталог
        </Link>
        {isAuthenticated && (
          <div className="card-actions">
            <Link to={`/orders?dessertId=${dessert._id}`} className="btn btn-primary">
              Оформить заказ
            </Link>
            <button type="button" className="btn btn-secondary" onClick={() => setEditing((v) => !v)}>
              {editing ? 'Скрыть форму' : 'Редактировать'}
            </button>
            <button type="button" className="btn btn-danger" onClick={() => handleDelete()}>
              Удалить
            </button>
          </div>
        )}
      </div>

      {isAuthenticated && editing && (
        <DessertForm
          initialDessert={dessert}
          onSaved={(updatedDessert) => {
            setDessert(updatedDessert);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      )}

      <article className="panel detail-card">
        <img
          src={dessert.imageUrl || '/images/default-cake.jpg'}
          alt={dessert.name}
          className="detail-img"
        />
        <div className="detail-body">
          <div className="card-meta-row">
            <span className="category-tag">{dessert.category}</span>
            <span className={dessert.inStock ? 'stock-tag' : 'stock-tag out'}>
              {dessert.inStock ? 'В наличии' : 'Под заказ'}
            </span>
          </div>

          <h1>{dessert.name}</h1>
          <div className="card-price-row">
            <strong>{dessert.price} ₽</strong>
            <span>Вес: {dessert.weightGrams} г</span>
          </div>

          <p>{dessert.description}</p>

          <div>
            <h3>Состав</h3>
            <ul className="ingredient-list">
              {(dessert.ingredients || []).map((item, idx) => (
                <li key={`${item}-${idx}`}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="timestamps">
            <div>Создано: {created.local} ({created.utc})</div>
            <div>Обновлено: {updated.local} ({updated.utc})</div>
          </div>
        </div>
      </article>
    </div>
  );
}
