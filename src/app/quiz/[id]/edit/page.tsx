'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

interface AnswerOption {
  id: string;
  text: string;
  isCorrect: boolean;
}

interface Question {
  id: string;
  type: string;
  contentType: string;
  text: string | null;
  imageUrl: string | null;
  points: number;
  timeLimitSec: number;
  answerOptions: AnswerOption[];
}

interface Quiz {
  id: string;
  title: string;
  description: string | null;
  questions: Question[];
}

export default function EditQuizPage() {
  const params = useParams();
  const router = useRouter();
  const { token } = useAuth();
  const quizId = params.id as string;

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);

  const [qText, setQText] = useState('');
  const [qType, setQType] = useState<'SINGLE_CHOICE' | 'MULTIPLE_CHOICE'>('SINGLE_CHOICE');
  const [qContentType, setQContentType] = useState<'TEXT' | 'IMAGE'>('TEXT');
  const [qImageUrl, setQImageUrl] = useState('');
  const [qPoints, setQPoints] = useState(100);
  const [qTime, setQTime] = useState(30);
  const [options, setOptions] = useState([
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
    { text: '', isCorrect: false },
  ]);

  useEffect(() => {
    if (!token) return;
    api<Quiz>(`/quizzes/${quizId}`, { token })
      .then(setQuiz)
      .catch((e) => setError(e.message));
  }, [quizId, token]);

  async function addQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError('');
    try {
      await api(`/quizzes/${quizId}/questions`, {
        method: 'POST',
        token,
        body: JSON.stringify({
          type: qType,
          contentType: qContentType,
          text: qContentType === 'TEXT' ? qText : null,
          imageUrl: qContentType === 'IMAGE' ? qImageUrl : null,
          points: qPoints,
          timeLimitSec: qTime,
          answerOptions: options.filter((o) => o.text.trim()),
        }),
      });
      const updated = await api<Quiz>(`/quizzes/${quizId}`, { token });
      setQuiz(updated);
      setShowForm(false);
      setQText('');
      setOptions([
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
        { text: '', isCorrect: false },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка');
    }
  }

  async function startSession() {
    if (!token) return;
    setStarting(true);
    try {
      const session = await api<{ id: string; roomCode: string }>('/sessions/start', {
        method: 'POST',
        token,
        body: JSON.stringify({ quizId }),
      });
      router.push(`/host/${session.roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка запуска');
    } finally {
      setStarting(false);
    }
  }

  function toggleCorrect(index: number) {
    setOptions((prev) => {
      const next = [...prev];
      if (qType === 'SINGLE_CHOICE') {
        next.forEach((o, i) => { o.isCorrect = i === index; });
      } else {
        next[index].isCorrect = !next[index].isCorrect;
      }
      return [...next];
    });
  }

  if (!quiz) {
    return <div className="container">{error || 'Загрузка...'}</div>;
  }

  return (
    <div className="container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <div>
          <h1>{quiz.title}</h1>
          {quiz.description && <p className="muted">{quiz.description}</p>}
        </div>
        <div className="btn-group">
          <button className="btn btn-primary" onClick={startSession} disabled={quiz.questions.length === 0 || starting}>
            {starting ? 'Запуск...' : 'Запустить квиз'}
          </button>
          <Link href="/dashboard" className="btn btn-outline">Назад</Link>
        </div>
      </div>

      {error && <p className="error-msg">{error}</p>}

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Вопросы ({quiz.questions.length})</h2>
          <button className="btn btn-primary btn-sm" onClick={() => setShowForm(!showForm)}>
            {showForm ? 'Отмена' : '+ Добавить вопрос'}
          </button>
        </div>

        {quiz.questions.map((q, i) => (
          <div key={q.id} className="list-item" style={{ flexDirection: 'column', alignItems: 'flex-start' }}>
            <div style={{ width: '100%', display: 'flex', justifyContent: 'space-between' }}>
              <strong>{i + 1}. {q.text || '[Изображение]'}</strong>
              <span className="muted">{q.points} б. · {q.timeLimitSec}с · {q.type === 'SINGLE_CHOICE' ? 'Один ответ' : 'Несколько'}</span>
            </div>
            {q.imageUrl && <img src={q.imageUrl} alt="" style={{ maxWidth: 200, marginTop: 8, borderRadius: 8 }} />}
            <div className="muted" style={{ marginTop: 4 }}>
              {q.answerOptions.map((o) => (
                <span key={o.id} style={{ marginRight: 12 }}>
                  {o.isCorrect ? '✓' : '○'} {o.text}
                </span>
              ))}
            </div>
          </div>
        ))}

        {showForm && (
          <form onSubmit={addQuestion} style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid var(--border)' }}>
            <div className="form-group">
              <label>Тип вопроса</label>
              <select value={qType} onChange={(e) => setQType(e.target.value as typeof qType)}>
                <option value="SINGLE_CHOICE">Одиночный выбор</option>
                <option value="MULTIPLE_CHOICE">Множественный выбор</option>
              </select>
            </div>
            <div className="form-group">
              <label>Контент</label>
              <select value={qContentType} onChange={(e) => setQContentType(e.target.value as typeof qContentType)}>
                <option value="TEXT">Текст</option>
                <option value="IMAGE">Изображение (URL)</option>
              </select>
            </div>
            {qContentType === 'TEXT' ? (
              <div className="form-group">
                <label>Текст вопроса</label>
                <textarea value={qText} onChange={(e) => setQText(e.target.value)} required />
              </div>
            ) : (
              <div className="form-group">
                <label>URL изображения</label>
                <input value={qImageUrl} onChange={(e) => setQImageUrl(e.target.value)} placeholder="https://..." required />
              </div>
            )}
            <div className="grid-2">
              <div className="form-group">
                <label>Баллы</label>
                <input type="number" min={10} value={qPoints} onChange={(e) => setQPoints(Number(e.target.value))} />
              </div>
              <div className="form-group">
                <label>Время (сек)</label>
                <input type="number" min={10} value={qTime} onChange={(e) => setQTime(Number(e.target.value))} />
              </div>
            </div>
            <label style={{ fontWeight: 500, fontSize: '0.875rem' }}>Варианты ответов (отметьте правильные)</label>
            {options.map((opt, i) => (
              <div key={i} style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <input
                  type={qType === 'SINGLE_CHOICE' ? 'radio' : 'checkbox'}
                  checked={opt.isCorrect}
                  onChange={() => toggleCorrect(i)}
                />
                <input
                  value={opt.text}
                  onChange={(e) => {
                    const next = [...options];
                    next[i].text = e.target.value;
                    setOptions(next);
                  }}
                  placeholder={`Вариант ${i + 1}`}
                  style={{ flex: 1 }}
                />
              </div>
            ))}
            <button type="submit" className="btn btn-primary" style={{ marginTop: '1rem' }}>Сохранить вопрос</button>
          </form>
        )}
      </div>
    </div>
  );
}
