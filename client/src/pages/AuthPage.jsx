import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const { login, loginWithToken, isAuthenticated } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [googleStatusMsg, setGoogleStatusMsg] = useState('');
  const [googleConfigured, setGoogleConfigured] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const token = searchParams.get('token');
    const oauthError = searchParams.get('error');
    if (token) {
      loginWithToken(token);
      navigate('/', { replace: true });
      return;
    }
    if (oauthError) {
      setGoogleStatusMsg(
        oauthError === 'google_not_configured'
          ? 'Google OAuth не настроен в server/.env.'
          : 'Не удалось выполнить вход через Google.'
      );
    }
  }, [searchParams, loginWithToken, navigate]);

  useEffect(() => {
    if (isAuthenticated) {
      navigate('/', { replace: true });
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    fetch('/api/auth/google/status')
      .then((res) => res.json())
      .then((data) => setGoogleConfigured(Boolean(data && data.configured)))
      .catch(() => setGoogleConfigured(false));
  }, []);

  function validateField(field, state) {
    if (field === 'name' && mode === 'register') {
      if (state.name.trim().length < 2) return 'Имя должно содержать минимум 2 символа';
    }
    if (field === 'email') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.email.trim())) {
        return 'Введите корректный email';
      }
    }
    if (field === 'password') {
      if (state.password.length < 6) return 'Пароль должен содержать минимум 6 символов';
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

    const fields = mode === 'register' ? ['name', 'email', 'password'] : ['email', 'password'];
    const nextErrors = {};
    for (const f of fields) {
      const msg = validateField(f, form);
      if (msg) nextErrors[f] = msg;
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const endpoint = mode === 'register' ? '/api/auth/register' : '/api/auth/login';
      const payload =
        mode === 'register'
          ? { name: form.name.trim(), email: form.email.trim(), password: form.password }
          : { email: form.email.trim(), password: form.password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        if (data.errors) setErrors((prev) => ({ ...prev, ...data.errors }));
        setServerError(data.message || 'Ошибка авторизации');
        return;
      }
      login(data.token, data.user);
      navigate('/');
    } catch {
      setServerError('Не удалось подключиться к серверу');
    } finally {
      setSubmitting(false);
    }
  }

  function handleGoogleLogin() {
    if (!googleConfigured) {
      setGoogleStatusMsg(
        'Google OAuth не настроен: укажите GOOGLE_CLIENT_ID и GOOGLE_CLIENT_SECRET в server/.env.'
      );
      return;
    }
    window.location.href = '/api/auth/google';
  }

  return (
    <div className="auth-wrap">
      <section className="panel form-vertical">
        <div className="auth-tabs">
          <button
            type="button"
            className={mode === 'login' ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => {
              setMode('login');
              setErrors({});
              setServerError('');
            }}
          >
            Вход
          </button>
          <button
            type="button"
            className={mode === 'register' ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => {
              setMode('register');
              setErrors({});
              setServerError('');
            }}
          >
            Регистрация
          </button>
        </div>

        <h1>{mode === 'login' ? 'Вход для сотрудника' : 'Регистрация сотрудника'}</h1>

        {serverError && <div className="alert-error">{serverError}</div>}

        <form className="form-vertical" onSubmit={handleSubmit} noValidate>
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-name">Имя</label>
              <input
                id="auth-name"
                type="text"
                value={form.name}
                onChange={(e) => handleChange('name', e.target.value)}
                onBlur={() => handleBlur('name')}
              />
              {errors.name && <span className="field-error">{errors.name}</span>}
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              type="email"
              value={form.email}
              onChange={(e) => handleChange('email', e.target.value)}
              onBlur={() => handleBlur('email')}
            />
            {errors.email && <span className="field-error">{errors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Пароль</label>
            <input
              id="auth-password"
              type="password"
              value={form.password}
              onChange={(e) => handleChange('password', e.target.value)}
              onBlur={() => handleBlur('password')}
            />
            {errors.password && <span className="field-error">{errors.password}</span>}
          </div>

          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Выполнение...' : mode === 'login' ? 'Войти' : 'Зарегистрироваться'}
          </button>
        </form>

        <hr className="divider" />

        <button type="button" className="btn btn-secondary" onClick={() => handleGoogleLogin()}>
          Войти через Google OAuth 2.0
        </button>
        {googleStatusMsg && <div className="alert-info">{googleStatusMsg}</div>}

        <p className="muted-text">
          Тестовый доступ из сидера: <code>demo@bakery.local</code> / <code>password123</code>
        </p>
      </section>
    </div>
  );
}
