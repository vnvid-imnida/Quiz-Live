'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

interface Quiz {
  id: string;
  title: string;
  status: string;
  category: string | null;
  _count: { questions: number; sessions: number };
  updatedAt: string;
}

interface HistoryItem {
  id: string;
  totalScore: number;
  joinedAt: string;
  session: { quiz: { title: string } };
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, token, isLoading } = useAuth();
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && !user) {
      router.push('/login');
    }
  }, [user, isLoading, router]);

  useEffect(() => {
    if (!token) return;

    async function load() {
      try {
        if (user?.role === 'ORGANIZER') {
          const q = await api<Quiz[]>('/quizzes', { token: token! });
          setQuizzes(q);
        }
        const h = await api<HistoryItem[]>('/quizzes/history', { token: token! });
        setHistory(h);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Ошибка загрузки');
      }
    }
    load();
  }, [token, user]);

  if (isLoading || !user) {
    return <div className="container">Загрузка...</div>;
  }

  const statusBadge = (status: string) => {
    const map: Record<string, string> = {
      DRAFT: 'badge-draft',
      PUBLISHED: 'badge-published',
      ARCHIVED: 'badge-draft',
    };
    const labels: Record<string, string> = {
      DRAFT: 'Черновик',
      PUBLISHED: 'Опубликован',
      ARCHIVED: 'Архив',
    };
    return <span className={`badge ${map[status] || 'badge-draft'}`}>{labels[status] || status}</span>;
  };

  return (
    <div className="container">
      <h1 style={{ marginBottom: '1.5rem' }}>Личный кабинет</h1>
      <p className="muted" style={{ marginBottom: '1.5rem' }}>
        {user.role === 'ORGANIZER' ? 'Организатор' : 'Участник'} · {user.email}
      </p>
      {error && <p className="error-msg">{error}</p>}

      <div className="grid-2">
        {user.role === 'ORGANIZER' && (
          <div className="card">
            <h2>Мои квизы</h2>
            {quizzes.length === 0 ? (
              <p className="muted">Пока нет квизов</p>
            ) : (
              quizzes.map((q) => (
                <div key={q.id} className="list-item">
                  <div>
                    <Link href={`/quiz/${q.id}/edit`}><strong>{q.title}</strong></Link>
                    <div className="muted">{q._count.questions} вопросов</div>
                  </div>
                  {statusBadge(q.status)}
                </div>
              ))
            )}
            <Link href="/quiz/create" className="btn btn-primary" style={{ marginTop: '1rem', width: '100%' }}>
              + Создать квиз
            </Link>
          </div>
        )}

        <div className="card">
          <h2>История участия</h2>
          {history.length === 0 ? (
            <p className="muted">Вы ещё не участвовали в квизах</p>
          ) : (
            history.map((h) => (
              <div key={h.id} className="list-item">
                <div>
                  <strong>{h.session.quiz.title}</strong>
                  <div className="muted">
                    {new Date(h.joinedAt).toLocaleDateString('ru-RU')}
                  </div>
                </div>
                <span className="score">{h.totalScore}</span>
              </div>
            ))
          )}
          <Link href="/join" className="btn btn-outline" style={{ marginTop: '1rem', width: '100%' }}>
            Присоединиться к квизу
          </Link>
        </div>
      </div>
    </div>
  );
}
