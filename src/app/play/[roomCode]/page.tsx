'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuizSocket } from '@/lib/useQuizSocket';
import { Leaderboard } from '@/components/Leaderboard';

interface SessionData {
  sessionId: string;
  roomCode: string;
  participantId: string;
  displayName: string;
}

export default function PlayPage() {
  const params = useParams();
  const router = useRouter();
  const roomCode = (params.roomCode as string)?.toUpperCase();

  const [sessionData, setSessionData] = useState<SessionData | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    const raw = sessionStorage.getItem('quizSession');
    if (!raw) {
      router.push(`/join?code=${roomCode}`);
      return;
    }
    const data = JSON.parse(raw) as SessionData;
    if (data.roomCode !== roomCode) {
      router.push(`/join?code=${roomCode}`);
      return;
    }
    setSessionData(data);
  }, [roomCode, router]);

  const {
    connected,
    status,
    currentQuestion,
    currentQuestionIndex,
    questionCount,
    leaderboard,
    answerRevealed,
    answerResult,
    timeLeft,
    submitAnswer,
  } = useQuizSocket(roomCode, sessionData?.participantId, 'player');

  useEffect(() => {
    setSelected([]);
    setSubmitted(false);
  }, [currentQuestionIndex]);

  const formatTime = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;

  function toggleOption(optionId: string) {
    if (!currentQuestion || submitted || answerRevealed) return;

    if (currentQuestion.type === 'SINGLE_CHOICE') {
      setSelected([optionId]);
    } else {
      setSelected((prev) =>
        prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
      );
    }
  }

  function handleSubmit() {
    if (selected.length === 0 || submitted) return;
    submitAnswer(selected);
    setSubmitted(true);
  }

  if (!sessionData || !connected) {
    return <div className="container">Подключение...</div>;
  }

  if (status === 'FINISHED') {
    return (
      <div className="container">
        <Leaderboard
          items={leaderboard}
          title="🏆 Результаты квиза"
          highlightId={sessionData.participantId}
        />
        <Link href="/dashboard" className="btn btn-outline" style={{ display: 'block', textAlign: 'center', marginTop: '1rem' }}>
          В личный кабинет
        </Link>
      </div>
    );
  }

  if (status === 'WAITING') {
    return (
      <div className="container">
        <div className="card waiting">
          <h2>Ожидание старта</h2>
          <p>Комната: <strong>{roomCode}</strong></p>
          <p>Вы вошли как <strong>{sessionData.displayName}</strong></p>
          <p>Организатор скоро запустит квиз...</p>
        </div>
      </div>
    );
  }

  if (!currentQuestion) {
    return <div className="container">Загрузка вопроса...</div>;
  }

  const canAnswer = !submitted && !answerRevealed && timeLeft > 0;

  return (
    <div className="container">
      <div className="card" style={{ maxWidth: 600, margin: '2rem auto' }}>
        <div className="timer">{formatTime(timeLeft)}</div>
        <p className="muted" style={{ textAlign: 'center' }}>
          Вопрос {currentQuestionIndex + 1} из {questionCount} · {currentQuestion.points} б.
        </p>
        <div className="question-text">{currentQuestion.text || ''}</div>
        {currentQuestion.imageUrl && (
          <img src={currentQuestion.imageUrl} alt="" style={{ maxWidth: '100%', borderRadius: 8, marginBottom: '1rem' }} />
        )}

        <div className="answers">
          {currentQuestion.answerOptions.map((opt) => {
            const isSelected = selected.includes(opt.id);
            let className = 'answer-btn';
            if (isSelected) className += ' selected';
            if (answerRevealed) {
              if (opt.isCorrect) className += ' correct';
              else if (isSelected) className += ' incorrect';
            }
            return (
              <button
                key={opt.id}
                className={className}
                onClick={() => toggleOption(opt.id)}
                disabled={!canAnswer}
              >
                {opt.text}
              </button>
            );
          })}
        </div>

        {canAnswer && (
          <button
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '1.5rem' }}
            onClick={handleSubmit}
            disabled={selected.length === 0}
          >
            Отправить ответ
          </button>
        )}

        {answerResult?.error && <p className="error-msg" style={{ marginTop: '1rem' }}>{answerResult.error}</p>}
        {submitted && answerResult && !answerResult.error && (
          <p className="success-msg" style={{ marginTop: '1rem', textAlign: 'center' }}>
            {answerResult.isCorrect ? `Верно! +${answerResult.pointsEarned} баллов` : 'Неверно'}
            {answerResult.totalScore !== undefined && ` · Всего: ${answerResult.totalScore}`}
          </p>
        )}
      </div>
    </div>
  );
}
