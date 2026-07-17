# QuizLive — Веб-приложение для интерактивных квизов

MVP для проведения квизов в реальном времени: регистрация, создание опросов, подключение по коду комнаты, WebSocket-синхронизация, лидерборд.

## Стек технологий

| Слой | Технология | Обоснование |
|------|------------|-------------|
| Frontend | Next.js 14 (React) | SSR, маршрутизация, API routes |
| Backend | Node.js + Express | REST API, интеграция с Socket.IO |
| Real-time | Socket.IO | Синхронизация вопросов и ответов |
| БД | SQLite + Prisma | Простой старт без установки PostgreSQL |
| Auth | JWT + bcrypt | Стандартная схема для SPA |

## Ссылки

- **Макеты (HTML-прототип):** `design/prototype/index.html` — открыть в браузере
- **Miro (user flow):** [добавить ссылку после создания доски]
- **Figma:** [опционально, через веб-версию]
- **Репозиторий:** [добавить после публикации на GitHub]

## Быстрый старт

```bash
# Установка зависимостей
npm install

# Настройка БД
cp .env.example .env
npx prisma migrate dev
npx prisma db seed

# Запуск (frontend + backend + socket)
npm run dev
```

- Frontend: http://localhost:3000
- API: http://localhost:3001
- Socket.IO: ws://localhost:3001

## Структура проекта

```
quiz-website/
├── design/prototype/     # HTML-прототип UI
├── docs/                 # DESIGN.md, DATABASE.md
├── prisma/               # Схема БД
├── server/               # Express + Socket.IO
├── src/                  # Next.js приложение
└── package.json
```

## Документация

- [Проектирование UI](docs/DESIGN.md)
- [Модель БД](docs/DATABASE.md)

## Этапы разработки

1. ✅ Проектирование UI (документация + HTML-прототип)
2. ✅ Модель базы данных (Prisma)
3. 🔄 Веб-интерфейс (Next.js)
4. 🔄 Серверная часть (Express API)
5. 🔄 WebSocket (Socket.IO)
6. ⏳ Тестирование
