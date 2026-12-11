import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import CakeDesigner from '../components/CakeDesigner';
import CatalogOrderForm from '../components/CatalogOrderForm';
import OrderManager from '../components/OrderManager';
import OrderTimer from '../components/OrderTimer';

export default function OrdersPage() {
  const { isAuthenticated, token } = useAuth();
  const [searchParams] = useSearchParams();
  const dessertId = searchParams.get('dessertId') || '';

  const [orderMode, setOrderMode] = useState(dessertId ? 'catalog' : 'cake');
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  const [latestOrder, setLatestOrder] = useState(null);

  useEffect(() => {
    if (dessertId) {
      setOrderMode('catalog');
    }
  }, [dessertId]);

  if (!isAuthenticated) {
    return (
      <section className="panel page-stack">
        <h1>Заказы и финансовый учёт</h1>
        <p className="muted-text">
          Раздел оформления заказов и финансового учёта доступен только авторизованным сотрудникам.
        </p>
        <div>
          <Link to="/auth" className="btn btn-primary">
            Войти в систему
          </Link>
        </div>
      </section>
    );
  }

  function handleOrderCreated(savedOrder) {
    setLatestOrder(savedOrder);
    setRefreshTrigger((prev) => prev + 1);
  }

  return (
    <div className="page-stack">
      <div className="page-header">
        <h1>Оформление заказов и финансовый учёт</h1>
        <div className="auth-tabs">
          <button
            type="button"
            className={orderMode === 'cake' ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => setOrderMode('cake')}
          >
            Конструктор торта
          </button>
          <button
            type="button"
            className={orderMode === 'catalog' ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => setOrderMode('catalog')}
          >
            Заказ из каталога
          </button>
        </div>
      </div>

      <OrderTimer latestOrder={latestOrder} />

      {orderMode === 'catalog' ? (
        <CatalogOrderForm initialDessertId={dessertId} onOrderCreated={handleOrderCreated} />
      ) : (
        <CakeDesigner defaultWeightKg={2} onOrderCreated={handleOrderCreated} />
      )}

      <OrderManager token={token} refreshTrigger={refreshTrigger} />
    </div>
  );
}
