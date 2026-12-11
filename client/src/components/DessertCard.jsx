import { Link } from 'react-router-dom';
import { formatDualDate } from '../utils/dateFormat';

export default function DessertCard({
  dessert = {},
  isAuthenticated = false,
  onEdit = () => {},
  onDelete = () => {},
}) {
  const created = formatDualDate(dessert.createdAt);
  const updated = formatDualDate(dessert.updatedAt);

  return (
    <article className="dessert-card">
      <img
        src={dessert.imageUrl || '/images/default-cake.jpg'}
        alt={dessert.name || 'Десерт'}
        className="dessert-card-img"
      />
      <div className="dessert-card-body">
        <div className="card-meta-row">
          <span className="category-tag">{dessert.category || 'Десерт'}</span>
          <span className={dessert.inStock ? 'stock-tag' : 'stock-tag out'}>
            {dessert.inStock ? 'В наличии' : 'Под заказ'}
          </span>
        </div>

        <h3>
          <Link to={`/desserts/${dessert._id}`}>{dessert.name}</Link>
        </h3>

        <p className="card-desc">{dessert.description}</p>

        <div className="card-price-row">
          <strong>{dessert.price} ₽</strong>
          <span>{dessert.weightGrams} г</span>
        </div>

        <div className="timestamps">
          <div>Создано: {created.local} ({created.utc})</div>
          <div>Обновлено: {updated.local} ({updated.utc})</div>
        </div>

        <div className="card-actions">
          <Link to={`/desserts/${dessert._id}`} className="btn btn-secondary">
            Подробнее
          </Link>
          {isAuthenticated && (
            <>
              <Link to={`/orders?dessertId=${dessert._id}`} className="btn btn-primary">
                Оформить заказ
              </Link>
              <button type="button" className="btn btn-secondary" onClick={() => onEdit(dessert)}>
                Изменить
              </button>
              <button type="button" className="btn btn-danger" onClick={() => onDelete(dessert._id)}>
                Удалить
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}
