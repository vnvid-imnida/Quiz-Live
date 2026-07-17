'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { api } from '@/lib/api';

export default function HomePage() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState('');
  const [error, setError] = useState('');

  async function handleJoin(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    const code = roomCode.trim().toUpperCase();
    if (code.length !== 6) {
      setError('Код должен содержать 6 символов');
      return;
    }
    try {
      await api(`/sessions/room/${code}`);
      router.push(`/join?code=${code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Комната не найдена');
    }
  }

  return (
    <div className="container">
      <div className="hero">
        <h1>Интерактивные квизы<br />в реальном времени</h1>
        <p>Создавайте опросы, подключайте участников по коду и соревнуйтесь за первое место</p>
        <div className="btn-group" style={{ justifyContent: 'center' }}>
          <Link href="/register" className="btn btn-primary">Регистрация</Link>
          <Link href="/login" className="btn btn-outline">Войти</Link>
        </div>
      </div>

      <div className="card" style={{ maxWidth: 400, margin: '0 auto' }}>
        <h2>Присоединиться к квизу</h2>
        <form onSubmit={handleJoin}>
          <div className="form-group">
            <label>Код комнаты</label>
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="AB12CD"
              maxLength={6}
              style={{ textTransform: 'uppercase', textAlign: 'center', fontSize: '1.5rem', letterSpacing: '0.3rem' }}
            />
          </div>
          {error && <p className="error-msg">{error}</p>}
          <button type="submit" className="btn btn-accent" style={{ width: '100%' }}>
            Присоединиться
          </button>
        </form>
      </div>
    </div>
  );
}
