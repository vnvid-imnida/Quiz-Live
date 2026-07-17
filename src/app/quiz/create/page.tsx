'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

const CATEGORIES = ['Общее', 'IT', 'Наука', 'История', 'Кино', 'Спорт', 'Другое'];

export default function CreateQuizPage() {
  const router = useRouter();
  const { token, user } = useAuth();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('IT');
  const [defaultTime, setDefaultTime] = useState(30);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!user || user.role !== 'ORGANIZER') {
    return (
      <div className="container">
        <p>Доступ только для организаторов. <a href="/login">Войти</a></p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError('');
    setLoading(true);
    try {
      const quiz = await api<{ id: string }>('/quizzes', {
        method: 'POST',
        token,
        body: JSON.stringify({
          title,
          description,
          category,
          defaultTimePerQuestion: defaultTime,
        }),
      });
      router.push(`/quiz/${quiz.id}/edit`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 560, margin: '2rem auto' }}>
        <h2>Создать квиз</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label>Название</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="form-group">
            <label>Описание</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
          <div className="form-group">
            <label>Категория</label>
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div className="form-group">
            <label>Время на вопрос по умолчанию (сек)</label>
            <input type="number" min={10} max={120} value={defaultTime} onChange={(e) => setDefaultTime(Number(e.target.value))} />
          </div>
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Создание...' : 'Создать и добавить вопросы'}
          </button>
        </form>
      </div>
    </div>
  );
}
