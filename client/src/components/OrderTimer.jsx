import { useEffect, useState } from 'react';

const TIMER_STORAGE_KEY = 'bakery_order_timer';
const DEFAULT_DURATION_MS = 15000;

function readStoredTimer() {
  try {
    const raw = localStorage.getItem(TIMER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export default function OrderTimer({ latestOrder = null }) {
  const [timerState, setTimerState] = useState(() => readStoredTimer());
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    if (!latestOrder || !latestOrder._id) return;
    const nextTimer = {
      orderId: latestOrder._id,
      orderTitle: `${latestOrder.customerName} (${latestOrder.totalPrice} ₽)`,
      endTime: Date.now() + DEFAULT_DURATION_MS,
    };
    localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(nextTimer));
    setTimerState(nextTimer);
    setIsReady(false);
  }, [latestOrder]);

  useEffect(() => {
    if (!timerState || !timerState.endTime) {
      setSecondsLeft(0);
      setIsReady(false);
      return undefined;
    }

    const remainingMs = timerState.endTime - Date.now();
    if (remainingMs <= 0) {
      setSecondsLeft(0);
      setIsReady(true);
      return undefined;
    }

    setIsReady(false);
    setSecondsLeft(Math.ceil(remainingMs / 1000));

    const timeoutId = setTimeout(() => {
      setSecondsLeft(0);
      setIsReady(true);
    }, remainingMs);

    const tickId = setInterval(() => {
      const left = Math.max(0, Math.ceil((timerState.endTime - Date.now()) / 1000));
      setSecondsLeft(left);
    }, 1000);

    return () => {
      clearTimeout(timeoutId);
      clearInterval(tickId);
    };
  }, [timerState]);

  function handleDismiss() {
    localStorage.removeItem(TIMER_STORAGE_KEY);
    setTimerState(null);
    setSecondsLeft(0);
    setIsReady(false);
  }

  if (!timerState) {
    return null;
  }

  if (isReady) {
    return (
      <div className="order-ready-notice" role="status">
        <div>
          <strong>Заказ готов к выдаче:</strong> {timerState.orderTitle}
        </div>
        <button type="button" className="btn btn-secondary" onClick={() => handleDismiss()}>
          Закрыть
        </button>
      </div>
    );
  }

  return (
    <div className="order-timer-bar" role="status">
      <span>
        Подготовка заказа «{timerState.orderTitle}» — уведомление о готовности через {secondsLeft} с
      </span>
      <button type="button" className="btn btn-secondary" onClick={() => handleDismiss()}>
        Сбросить таймер
      </button>
    </div>
  );
}
