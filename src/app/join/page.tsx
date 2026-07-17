'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

function JoinForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const code = searchParams.get('code') || '';

  const [roomCode, setRoomCode] = useState(code);
  const [displayName, setDisplayName] = useState(user?.name || '');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user?.name) setDisplayName(user.name);
  }, [user]);

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await api<{
        session: { id: string; roomCode: string };
        participant: { id: string; displayName: string };
      }>('/sessions/join', {
        method: 'POST',
        body: JSON.stringify({
          roomCode,
          displayName,
          userId: user?.id,
        }),
      });

      sessionStorage.setItem('quizSession', JSON.stringify({
        sessionId: data.session.id,
        roomCode: data.session.roomCode,
        participantId: data.participant.id,
        displayName: data.participant.displayName,
      }));

      router.push(`/play/${data.session.roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка подключения');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 480, margin: '2rem auto' }}>
        <h2>Присоединиться к квизу</h2>
        <form onSubmit={handleJoin}>
          <div className="form-group">
            <label>Код комнаты</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              maxLength={6}
              required
              style={{ textTransform: 'uppercase', textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.3rem' }}
            />
          </div>
          <div className="form-group">
            <label>Ваше имя</label>
            <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
          </div>
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-accent" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Подключение...' : 'Войти в комнату'}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function JoinPage() {
  return (
    <Suspense fallback={<div className="container">Загрузка...</div>}>
      <JoinForm />
    </Suspense>
  );
}
