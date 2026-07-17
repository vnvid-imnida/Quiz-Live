'use client';

import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';

export function Nav() {
  const { user, logout } = useAuth();

  return (
    <nav style={{
      background: 'var(--card)',
      padding: '1rem 2rem',
      boxShadow: 'var(--shadow)',
      display: 'flex',
      justifyContent: 'space-between',
      alignItems: 'center',
    }}>
      <Link href="/" style={{ fontWeight: 700, fontSize: '1.25rem', color: 'var(--primary)', textDecoration: 'none' }}>
        QuizLive
      </Link>
      <div style={{ display: 'flex', gap: '1.25rem', alignItems: 'center' }}>
        {user ? (
          <>
            <Link href="/dashboard">Кабинет</Link>
            {user.role === 'ORGANIZER' && <Link href="/quiz/create">Создать квиз</Link>}
            <span className="muted">{user.name}</span>
            <button className="btn btn-outline btn-sm" onClick={logout}>Выйти</button>
          </>
        ) : (
          <>
            <Link href="/login">Войти</Link>
            <Link href="/register" className="btn btn-primary btn-sm">Регистрация</Link>
          </>
        )}
      </div>
    </nav>
  );
}
