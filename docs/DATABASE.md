# Модель базы данных

## ER-диаграмма

```mermaid
erDiagram
    User ||--o{ Quiz : creates
    User ||--o{ QuizSession : hosts
    User ||--o{ Participant : participates
    Quiz ||--o{ Question : contains
    Quiz ||--o{ QuizSession : has
    Question ||--o{ AnswerOption : has
    QuizSession ||--o{ Participant : includes
    QuizSession ||--o{ SessionQuestion : tracks
    Question ||--o{ SessionQuestion : used_in
    Participant ||--o{ UserAnswer : submits
    SessionQuestion ||--o{ UserAnswer : receives

    User {
        uuid id PK
        string email UK
        string password_hash
        string name
        enum role "PARTICIPANT|ORGANIZER"
        datetime created_at
    }

    Quiz {
        uuid id PK
        uuid creator_id FK
        string title
        string description
        string category
        int default_time_per_question
        enum status "DRAFT|PUBLISHED|ARCHIVED"
        datetime created_at
        datetime updated_at
    }

    Question {
        uuid id PK
        uuid quiz_id FK
        int order_index
        enum type "SINGLE_CHOICE|MULTIPLE_CHOICE"
        enum content_type "TEXT|IMAGE"
        string text
        string image_url
        int points
        int time_limit_sec
    }

    AnswerOption {
        uuid id PK
        uuid question_id FK
        int order_index
        string text
        boolean is_correct
    }

    QuizSession {
        uuid id PK
        uuid quiz_id FK
        uuid host_id FK
        string room_code UK
        enum status "WAITING|ACTIVE|FINISHED"
        int current_question_index
        datetime started_at
        datetime finished_at
        datetime created_at
    }

    Participant {
        uuid id PK
        uuid session_id FK
        uuid user_id FK
        string display_name
        int total_score
        datetime joined_at
    }

    SessionQuestion {
        uuid id PK
        uuid session_id FK
        uuid question_id FK
        int question_index
        datetime shown_at
        datetime closed_at
    }

    UserAnswer {
        uuid id PK
        uuid participant_id FK
        uuid session_question_id FK
        json selected_option_ids
        boolean is_correct
        int points_earned
        datetime answered_at
    }
```

---

## Описание сущностей

### User
Пользователь системы. Роль определяет доступ к функциям организатора.

### Quiz
Шаблон квиза, создаётся организатором. Содержит набор вопросов и настройки по умолчанию.

### Question
Вопрос квиза. Поддерживает текстовый и графический контент, одиночный и множественный выбор.

### AnswerOption
Вариант ответа на вопрос. Для `MULTIPLE_CHOICE` может быть несколько `is_correct = true`.

### QuizSession
Активная или завершённая сессия квиза. `room_code` — 6-символьный код для подключения участников.

### Participant
Участник конкретной сессии. Может быть привязан к User или гость с `display_name`.

### SessionQuestion
Фиксация показа вопроса в сессии (время показа и закрытия).

### UserAnswer
Ответ участника на вопрос в рамках сессии. `selected_option_ids` — JSON-массив UUID вариантов.

---

## Индексы

| Таблица | Поле | Назначение |
|---------|------|------------|
| User | email | Быстрый поиск при логине |
| QuizSession | room_code | Подключение по коду |
| QuizSession | quiz_id, status | Список активных сессий |
| Question | quiz_id, order_index | Загрузка вопросов по порядку |
| Participant | session_id | Список участников сессии |
| UserAnswer | participant_id, session_question_id | Уникальность ответа |

---

## Правила подсчёта баллов

1. **SINGLE_CHOICE:** полные баллы, если выбран единственный правильный вариант; иначе 0.
2. **MULTIPLE_CHOICE:** полные баллы, если набор выбранных совпадает с набором правильных; иначе 0.
3. Ответ после `closed_at` сессии вопроса не принимается.
4. Повторный ответ на тот же вопрос запрещён (UNIQUE constraint).

---

## Технология

- **СУБД:** PostgreSQL (или SQLite для локальной разработки)
- **ORM:** Prisma
- **Миграции:** `prisma migrate dev`
