const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, requireOrganizer } = require('../middleware/auth');
const { generateRoomCode } = require('../utils/roomCode');

const router = express.Router();

router.post('/join', async (req, res) => {
  try {
    const { roomCode, displayName, userId } = req.body;
    const code = roomCode?.trim().toUpperCase();

    if (!code || code.length !== 6) {
      return res.status(400).json({ error: 'Введите 6-символьный код комнаты' });
    }
    if (!displayName?.trim()) {
      return res.status(400).json({ error: 'Укажите имя' });
    }

    const session = await prisma.quizSession.findUnique({
      where: { roomCode: code },
      include: {
        quiz: {
          include: {
            questions: {
              orderBy: { orderIndex: 'asc' },
              include: { answerOptions: { orderBy: { orderIndex: 'asc' } } },
            },
          },
        },
        participants: { orderBy: { totalScore: 'desc' } },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Комната не найдена' });
    }
    if (session.status === 'FINISHED') {
      return res.status(400).json({ error: 'Квиз уже завершён' });
    }

    let participant = null;
    if (userId) {
      participant = await prisma.participant.findFirst({
        where: { sessionId: session.id, userId },
      });
    }

    if (!participant) {
      participant = await prisma.participant.create({
        data: {
          sessionId: session.id,
          userId: userId || null,
          displayName: displayName.trim(),
        },
      });
    }

    res.json({
      session: {
        id: session.id,
        roomCode: session.roomCode,
        status: session.status,
        currentQuestionIndex: session.currentQuestionIndex,
        quiz: {
          id: session.quiz.id,
          title: session.quiz.title,
          questionCount: session.quiz.questions.length,
        },
      },
      participant: {
        id: participant.id,
        displayName: participant.displayName,
        totalScore: participant.totalScore,
      },
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка подключения к комнате' });
  }
});

router.get('/room/:code', async (req, res) => {
  try {
    const session = await prisma.quizSession.findUnique({
      where: { roomCode: req.params.code.toUpperCase() },
      select: {
        id: true,
        roomCode: true,
        status: true,
        currentQuestionIndex: true,
        quiz: { select: { title: true } },
        _count: { select: { participants: true } },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Комната не найдена' });
    }
    res.json(session);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка' });
  }
});

router.post('/start', authMiddleware, requireOrganizer, async (req, res) => {
  try {
    const { quizId } = req.body;

    const quiz = await prisma.quiz.findUnique({
      where: { id: quizId },
      include: { questions: true },
    });

    if (!quiz || quiz.creatorId !== req.user.id) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }
    if (quiz.questions.length === 0) {
      return res.status(400).json({ error: 'Добавьте хотя бы один вопрос' });
    }

    let roomCode;
    let attempts = 0;
    do {
      roomCode = generateRoomCode();
      const existing = await prisma.quizSession.findUnique({ where: { roomCode } });
      if (!existing) break;
      attempts++;
    } while (attempts < 10);

    const session = await prisma.quizSession.create({
      data: {
        quizId: quiz.id,
        hostId: req.user.id,
        roomCode,
        status: 'WAITING',
      },
    });

    res.status(201).json(session);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка запуска сессии' });
  }
});

router.get('/:id/leaderboard', async (req, res) => {
  try {
    const participants = await prisma.participant.findMany({
      where: { sessionId: req.params.id },
      orderBy: { totalScore: 'desc' },
      select: {
        id: true,
        displayName: true,
        totalScore: true,
      },
    });
    res.json(participants);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки лидерборда' });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const session = await prisma.quizSession.findUnique({
      where: { id: req.params.id },
      include: {
        quiz: {
          include: {
            questions: {
              orderBy: { orderIndex: 'asc' },
              include: { answerOptions: { orderBy: { orderIndex: 'asc' } } },
            },
          },
        },
        participants: { orderBy: { totalScore: 'desc' } },
      },
    });

    if (!session) {
      return res.status(404).json({ error: 'Сессия не найдена' });
    }
    res.json(session);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка' });
  }
});

module.exports = router;
