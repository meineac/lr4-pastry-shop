import { useContext, useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { formatLocalDate, formatUtcDate, getUserTimeZone } from '../utils/dateFormat';

export default function Navbar({ brandTitle = 'Кондитерская «Вариант 24»' }) {
  const { user, isAuthenticated, logout } = useContext(AuthContext);
  const [now, setNow] = useState(() => new Date());
  const navigate = useNavigate();
  const timeZone = getUserTimeZone();

  useEffect(() => {
    const intervalId = setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => clearInterval(intervalId);
  }, []);

  function handleLogout() {
    logout();
    navigate('/');
  }

  return (
    <header className="site-header">
      <nav className="nav-bar container">
        <div className="nav-links">
          <Link to="/" className="nav-brand">
            {brandTitle}
          </Link>
          <NavLink to="/" end className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Каталог
          </NavLink>
          <NavLink to="/recipes" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
            Рецепты
          </NavLink>
          {isAuthenticated && (
            <NavLink to="/orders" className={({ isActive }) => (isActive ? 'nav-link active' : 'nav-link')}>
              Заказы и учёт
            </NavLink>
          )}
        </div>

        <div className="nav-meta">
          <div className="time-box">
            <span>Таймзона: {timeZone}</span>
            <span>Local: {formatLocalDate(now)}</span>
            <span>UTC: {formatUtcDate(now)}</span>
          </div>
          {isAuthenticated ? (
            <div className="auth-controls">
              <span className="user-label">{user.name}</span>
              <button type="button" className="btn btn-secondary" onClick={() => handleLogout()}>
                Выйти
              </button>
            </div>
          ) : (
            <Link to="/auth" className="btn btn-primary">
              Войти
            </Link>
          )}
        </div>
      </nav>
    </header>
  );
}
