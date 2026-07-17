const express = require('express');
const { prisma } = require('../db');
const { authMiddleware, requireOrganizer } = require('../middleware/auth');

const router = express.Router();

router.use(authMiddleware);

router.get('/', async (req, res) => {
  try {
    const quizzes = await prisma.quiz.findMany({
      where: { creatorId: req.user.id },
      include: { _count: { select: { questions: true, sessions: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    res.json(quizzes);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки квизов' });
  }
});

router.get('/history', async (req, res) => {
  try {
    const participants = await prisma.participant.findMany({
      where: { userId: req.user.id },
      include: {
        session: {
          include: { quiz: { select: { title: true } } },
        },
      },
      orderBy: { joinedAt: 'desc' },
    });
    res.json(participants);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки истории' });
  }
});

router.post('/', requireOrganizer, async (req, res) => {
  try {
    const { title, description, category, defaultTimePerQuestion } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ error: 'Укажите название квиза' });
    }

    const quiz = await prisma.quiz.create({
      data: {
        creatorId: req.user.id,
        title: title.trim(),
        description: description?.trim() || null,
        category: category?.trim() || null,
        defaultTimePerQuestion: defaultTimePerQuestion || 30,
      },
    });
    res.status(201).json(quiz);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка создания квиза' });
  }
});

router.get('/:id', async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          include: { answerOptions: { orderBy: { orderIndex: 'asc' } } },
        },
      },
    });

    if (!quiz) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }
    if (quiz.creatorId !== req.user.id && req.user.role !== 'ORGANIZER') {
      return res.status(403).json({ error: 'Нет доступа' });
    }
    res.json(quiz);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка загрузки квиза' });
  }
});

router.put('/:id', requireOrganizer, async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.id } });
    if (!quiz || quiz.creatorId !== req.user.id) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }

    const { title, description, category, defaultTimePerQuestion, status } = req.body;
    const updated = await prisma.quiz.update({
      where: { id: req.params.id },
      data: {
        ...(title && { title: title.trim() }),
        ...(description !== undefined && { description: description?.trim() || null }),
        ...(category !== undefined && { category: category?.trim() || null }),
        ...(defaultTimePerQuestion && { defaultTimePerQuestion }),
        ...(status && { status }),
      },
    });
    res.json(updated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка обновления квиза' });
  }
});

router.post('/:id/questions', requireOrganizer, async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { questions: true } } },
    });
    if (!quiz || quiz.creatorId !== req.user.id) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }

    const {
      type,
      contentType,
      text,
      imageUrl,
      points,
      timeLimitSec,
      answerOptions,
    } = req.body;

    if (!answerOptions?.length || answerOptions.length < 2) {
      return res.status(400).json({ error: 'Добавьте минимум 2 варианта ответа' });
    }

    const hasCorrect = answerOptions.some((o) => o.isCorrect);
    if (!hasCorrect) {
      return res.status(400).json({ error: 'Отметьте хотя бы один правильный ответ' });
    }

    const question = await prisma.question.create({
      data: {
        quizId: quiz.id,
        orderIndex: quiz._count.questions,
        type: type || 'SINGLE_CHOICE',
        contentType: contentType || 'TEXT',
        text: text?.trim() || null,
        imageUrl: imageUrl?.trim() || null,
        points: points || 100,
        timeLimitSec: timeLimitSec || quiz.defaultTimePerQuestion,
        answerOptions: {
          create: answerOptions.map((opt, i) => ({
            orderIndex: i,
            text: opt.text.trim(),
            isCorrect: !!opt.isCorrect,
          })),
        },
      },
      include: { answerOptions: { orderBy: { orderIndex: 'asc' } } },
    });
    res.status(201).json(question);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка добавления вопроса' });
  }
});

router.delete('/:quizId/questions/:questionId', requireOrganizer, async (req, res) => {
  try {
    const quiz = await prisma.quiz.findUnique({ where: { id: req.params.quizId } });
    if (!quiz || quiz.creatorId !== req.user.id) {
      return res.status(404).json({ error: 'Квиз не найден' });
    }

    await prisma.question.delete({ where: { id: req.params.questionId } });
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Ошибка удаления вопроса' });
  }
});

module.exports = router;
