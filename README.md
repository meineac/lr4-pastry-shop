# Кондитерская (ЛР №4 — Вариант 24)

Веб-приложение кондитерской с каталогом десертов, книгой рецептов, конструктором индивидуального торта и финансовым учётом заказов.

## Стек
- **База данных:** MongoDB 7 (`docker-compose.yml`)
- **Сервер:** Node.js, Express, Mongoose, bcryptjs, jsonwebtoken, passport-google-oauth20, multer, cors, dotenv
- **Клиент:** React 18 (Vite, JavaScript), react-router-dom, нативный CSS

## Быстрый старт

1. Запустить MongoDB в Docker:
```bash
docker compose up -d
```

2. Установить зависимости сервера и настроить `.env`:
```bash
cd server
npm install
copy .env.example .env
```

3. Заполнить базу тестовыми данными (10 десертов, 5 рецептов, 5 заказов и пользователь `demo@bakery.local` / `password123`):
```bash
node seed.js
```

4. Запустить сервер (порт `5000`):
```bash
npm start
```

5. В отдельном терминале установить зависимости и запустить клиент (порт `5173`):
```bash
cd client
npm install
npm run dev
```

Открыть в браузере `http://localhost:5173`.

## Опциональные ключи в `server/.env`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` — для входа через Google OAuth 2.0 (без них сервер работает штатно).
- `OPENAI_API_KEY`, `OPENAI_BASE_URL`, `OPENAI_MODEL` — для генерации рецептов и описаний десертов на странице `/recipes`.
