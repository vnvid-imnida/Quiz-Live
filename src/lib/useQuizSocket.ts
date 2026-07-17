'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';

export interface AnswerOption {
  id: string;
  text: string;
  isCorrect?: boolean;
}

export interface Question {
  id: string;
  type: 'SINGLE_CHOICE' | 'MULTIPLE_CHOICE';
  contentType: 'TEXT' | 'IMAGE';
  text: string | null;
  imageUrl: string | null;
  points: number;
  timeLimitSec: number;
  answerOptions: AnswerOption[];
}

export interface Participant {
  id: string;
  displayName: string;
  totalScore: number;
}

export function useQuizSocket(roomCode: string, participantId?: string, role: 'host' | 'player' = 'player') {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState<'WAITING' | 'ACTIVE' | 'FINISHED'>('WAITING');
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(-1);
  const [questionCount, setQuestionCount] = useState(0);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [leaderboard, setLeaderboard] = useState<Participant[]>([]);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [answerResult, setAnswerResult] = useState<{ isCorrect?: boolean; pointsEarned?: number; totalScore?: number; error?: string } | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const joinRoom = useCallback(() => {
    if (!roomCode) return;
    const socket = io(SOCKET_URL);
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join-room', { roomCode, participantId, role });
    });

    socket.on('room-state', (data) => {
      setStatus(data.status);
      setCurrentQuestionIndex(data.currentQuestionIndex);
      setQuestionCount(data.questionCount);
      setCurrentQuestion(data.currentQuestion);
      setParticipants(data.participants);
      if (data.currentQuestion) {
        setTimeLeft(data.currentQuestion.timeLimitSec);
      }
    });

    socket.on('quiz-started', (data) => {
      setStatus('ACTIVE');
      setCurrentQuestionIndex(data.currentQuestionIndex);
      setCurrentQuestion(data.question);
      setAnswerRevealed(false);
      setAnswerResult(null);
      setTimeLeft(data.question.timeLimitSec);
    });

    socket.on('question-changed', (data) => {
      setCurrentQuestionIndex(data.currentQuestionIndex);
      setCurrentQuestion(data.question);
      setAnswerRevealed(false);
      setAnswerResult(null);
      setTimeLeft(data.question.timeLimitSec);
    });

    socket.on('answer-revealed', (data) => {
      setAnswerRevealed(true);
      setCurrentQuestion(data.question);
    });

    socket.on('answer-result', (data) => {
      setAnswerResult(data);
    });

    socket.on('leaderboard-update', (data) => {
      setLeaderboard(data.leaderboard);
      setParticipants(data.leaderboard);
    });

    socket.on('quiz-finished', (data) => {
      setStatus('FINISHED');
      setLeaderboard(data.leaderboard);
      setCurrentQuestion(null);
    });

    socket.on('participant-joined', () => {
      // refresh handled by host view
    });

    socket.on('disconnect', () => setConnected(false));

    return socket;
  }, [roomCode, participantId, role]);

  useEffect(() => {
    const socket = joinRoom();
    return () => {
      socket?.disconnect();
    };
  }, [joinRoom]);

  useEffect(() => {
    if (!currentQuestion || answerRevealed || status !== 'ACTIVE') return;
    if (timeLeft <= 0) return;

    const timer = setInterval(() => {
      setTimeLeft((t) => Math.max(0, t - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [currentQuestion, timeLeft, answerRevealed, status]);

  const startQuiz = () => socketRef.current?.emit('start-quiz', { roomCode });
  const nextQuestion = () => socketRef.current?.emit('next-question', { roomCode });
  const showAnswer = () => socketRef.current?.emit('show-answer', { roomCode });
  const finishQuiz = () => socketRef.current?.emit('finish-quiz', { roomCode });

  const submitAnswer = (selectedOptionIds: string[]) => {
    if (!participantId) return;
    socketRef.current?.emit('submit-answer', { roomCode, participantId, selectedOptionIds });
  };

  return {
    connected,
    status,
    currentQuestion,
    currentQuestionIndex,
    questionCount,
    participants,
    leaderboard,
    answerRevealed,
    answerResult,
    timeLeft,
    startQuiz,
    nextQuestion,
    showAnswer,
    finishQuiz,
    submitAnswer,
  };
}
