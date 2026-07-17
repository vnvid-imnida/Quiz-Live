'use client';

import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useQuizSocket } from '@/lib/useQuizSocket';
import { Leaderboard } from '@/components/Leaderboard';

export default function HostPage() {
  const params = useParams();
  const roomCode = (params.roomCode as string)?.toUpperCase();

  const {
    connected,
    status,
    currentQuestion,
    currentQuestionIndex,
    questionCount,
    participants,
    leaderboard,
    timeLeft,
    startQuiz,
    nextQuestion,
    showAnswer,
    finishQuiz,
  } = useQuizSocket(roomCode, undefined, 'host');

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  if (!connected) {
    return <div className="container">Подключение к комнате...</div>;
  }

  if (status === 'FINISHED') {
    return (
      <div className="container">
        <Leaderboard items={leaderboard} title="Квиз завершён" />
        <Link href="/dashboard" className="btn btn-outline" style={{ display: 'block', textAlign: 'center', marginTop: '1rem' }}>
          В личный кабинет
        </Link>
      </div>
    );
  }

  return (
    <div className="container">
      <h1 style={{ marginBottom: '1rem' }}>Панель организатора</h1>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <span className="muted">{participants.length} участников</span>
          </div>
          <span className={`badge ${status === 'ACTIVE' ? 'badge-active' : 'badge-draft'}`}>
            {status === 'WAITING' ? 'Ожидание' : status === 'ACTIVE' ? 'Активен' : 'Завершён'}
          </span>
        </div>

        <p className="muted" style={{ margin: '1rem 0' }}>Код для участников:</p>
        <div className="room-code">{roomCode}</div>

        {status === 'WAITING' && (
          <div className="waiting">
            <h2>Ожидание участников</h2>
            <p>Поделитесь кодом комнаты. Когда все готовы — нажмите «Старт».</p>
            <button className="btn btn-primary" onClick={startQuiz} style={{ marginTop: '1rem' }}>
              Старт квиза
            </button>
          </div>
        )}

        {status === 'ACTIVE' && currentQuestion && (
          <>
            <div className="timer">{formatTime(timeLeft)}</div>
            <p className="muted" style={{ textAlign: 'center' }}>
              Вопрос {currentQuestionIndex + 1} из {questionCount}
            </p>
            <div className="question-text">{currentQuestion.text || '[Изображение]'}</div>
            {currentQuestion.imageUrl && (
              <img src={currentQuestion.imageUrl} alt="" style={{ maxWidth: '100%', borderRadius: 8, marginBottom: '1rem' }} />
            )}
            <div className="btn-group" style={{ justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={nextQuestion}>
                {currentQuestionIndex + 1 >= questionCount ? 'Завершить' : 'Следующий вопрос'}
              </button>
              <button className="btn btn-outline" onClick={showAnswer}>Показать ответ</button>
              <button className="btn btn-danger" onClick={finishQuiz}>Завершить досрочно</button>
            </div>
          </>
        )}

        {participants.length > 0 && (
          <div style={{ marginTop: '2rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Лидерборд</h3>
            <Leaderboard items={participants} compact />
          </div>
        )}
      </div>
    </div>
  );
}
