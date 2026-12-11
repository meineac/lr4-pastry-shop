import React from 'react';
import { formatDualDate } from '../utils/dateFormat';

const STATUS_LABELS = {
  consultation: 'Консультация',
  design: 'Дизайн',
  baking: 'Приготовление',
  ready: 'Готов',
  delivered: 'Выдан',
};

class OrderManager extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      orders: [],
      loading: true,
      error: '',
      hoveredOrderId: null,
    };
    this._isMounted = false;
    this.abortController = null;
  }

  componentDidMount() {
    this._isMounted = true;
    this.fetchOrders();
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.refreshTrigger !== this.props.refreshTrigger ||
      prevProps.token !== this.props.token
    ) {
      this.fetchOrders();
    }
  }

  componentWillUnmount() {
    this._isMounted = false;
    if (this.abortController) {
      this.abortController.abort();
    }
  }

  async fetchOrders() {
    if (!this.props.token) {
      if (this._isMounted) {
        this.setState({ orders: [], loading: false, error: '' });
      }
      return;
    }

    if (this.abortController) {
      this.abortController.abort();
    }
    this.abortController = new AbortController();

    this.setState({ loading: true, error: '' });
    try {
      const res = await fetch('/api/orders', {
        headers: { Authorization: `Bearer ${this.props.token}` },
        signal: this.abortController.signal,
      });
      const data = await res.json().catch(() => []);
      if (!res.ok) {
        throw new Error(data.message || 'Не удалось загрузить заказы');
      }
      if (this._isMounted) {
        this.setState({ orders: Array.isArray(data) ? data : [], loading: false });
      }
    } catch (err) {
      if (err.name === 'AbortError') return;
      if (this._isMounted) {
        this.setState({ error: err.message || 'Ошибка загрузки заказов', loading: false });
      }
    }
  }

  onOrderManage = async (orderId, action, value) => {
    if (action === 'highlight') {
      this.setState({ hoveredOrderId: orderId });
      return;
    }

    const currentOrder = this.state.orders.find((o) => o._id === orderId);
    if (!currentOrder) return;

    try {
      if (action === 'delete') {
        const res = await fetch(`/api/orders/${orderId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${this.props.token}` },
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.message || 'Ошибка удаления заказа');
        }
        if (this._isMounted) {
          this.setState((prev) => ({
            orders: prev.orders.filter((item) => item._id !== orderId),
          }));
          this.props.onOrderUpdated();
        }
        return;
      }

      const patchBody =
        action === 'togglePaid'
          ? { paymentStatus: currentOrder.paymentStatus === 'paid' ? 'unpaid' : 'paid' }
          : action === 'status'
          ? { orderStatus: value }
          : null;

      if (!patchBody) return;

      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.props.token}`,
        },
        body: JSON.stringify(patchBody),
      });
      const updated = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(updated.message || 'Ошибка обновления заказа');
      }

      if (this._isMounted) {
        this.setState((prev) => ({
          orders: prev.orders.map((item) => (item._id === orderId ? updated : item)),
        }));
        this.props.onOrderUpdated();
      }
    } catch (err) {
      if (this._isMounted) {
        this.setState({ error: err.message || 'Ошибка операции с заказом' });
      }
    }
  };

  render() {
    const { orders, loading, error, hoveredOrderId } = this.state;

    const totalOrders = orders.length;
    const totalRevenue = orders.reduce((acc, item) => acc + (Number(item.totalPrice) || 0), 0);
    const paidRevenue = orders
      .filter((item) => item.paymentStatus === 'paid')
      .reduce((acc, item) => acc + (Number(item.totalPrice) || 0), 0);
    const unpaidRevenue = totalRevenue - paidRevenue;

    return (
      <section className="panel">
        <h2>Финансовый учёт и заказы</h2>

        <div className="finance-summary">
          <div className="summary-metric">
            <span>Всего заказов</span>
            <strong>{totalOrders}</strong>
          </div>
          <div className="summary-metric">
            <span>Общая выручка</span>
            <strong>{totalRevenue} ₽</strong>
          </div>
          <div className="summary-metric">
            <span>Оплачено</span>
            <strong>{paidRevenue} ₽</strong>
          </div>
          <div className="summary-metric">
            <span>Ожидает оплаты</span>
            <strong>{unpaidRevenue} ₽</strong>
          </div>
        </div>

        {error && <div className="alert-error">{error}</div>}

        {loading ? (
          <p className="muted-text">Загрузка заказов...</p>
        ) : orders.length === 0 ? (
          <p className="muted-text">Заказов пока нет.</p>
        ) : (
          <div className="table-wrap">
            <table className="order-table">
              <thead>
                <tr>
                  <th>Заказчик и состав</th>
                  <th>Сумма</th>
                  <th>Оплата</th>
                  <th>Статус</th>
                  <th>Доставка и даты (Local / UTC)</th>
                  <th>Действия</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const created = formatDualDate(order.createdAt);
                  const updated = formatDualDate(order.updatedAt);
                  const delivery = formatDualDate(order.deliveryDate);
                  const isHovered = hoveredOrderId === order._id;

                  return (
                    <tr
                      key={order._id}
                      className={isHovered ? 'row-highlighted' : ''}
                      onMouseEnter={() => this.onOrderManage(order._id, 'highlight')}
                    >
                      <td>
                        <strong>{order.customerName}</strong>
                        <div className="muted-text">{order.itemsDescription}</div>
                      </td>
                      <td>
                        <strong>{order.totalPrice} ₽</strong>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={
                            order.paymentStatus === 'paid' ? 'btn btn-secondary' : 'btn btn-primary'
                          }
                          onClick={() => this.onOrderManage(order._id, 'togglePaid')}
                        >
                          {order.paymentStatus === 'paid' ? 'Оплачено' : 'Не оплачено'}
                        </button>
                      </td>
                      <td>
                        <select
                          aria-label={`Статус заказа ${order.customerName}`}
                          value={order.orderStatus}
                          onChange={(e) => this.onOrderManage(order._id, 'status', e.target.value)}
                        >
                          {Object.entries(STATUS_LABELS).map(([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="timestamps">
                        <div>Доставка: {delivery.local}</div>
                        <div>Создан: {created.local} ({created.utc})</div>
                        <div>Изменён: {updated.local} ({updated.utc})</div>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-danger"
                          onClick={() => this.onOrderManage(order._id, 'delete')}
                        >
                          Удалить
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    );
  }
}

OrderManager.defaultProps = {
  token: '',
  refreshTrigger: 0,
  onOrderUpdated: () => {},
};

export default OrderManager;
