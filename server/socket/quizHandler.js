const { prisma } = require('../db');
const { calculateScore } = require('../utils/scoring');

function formatQuestionForClient(question, hideCorrect = true) {
  return {
    id: question.id,
    type: question.type,
    contentType: question.contentType,
    text: question.text,
    imageUrl: question.imageUrl,
    points: question.points,
    timeLimitSec: question.timeLimitSec,
    answerOptions: question.answerOptions.map((o) => ({
      id: o.id,
      text: o.text,
      ...(hideCorrect ? {} : { isCorrect: o.isCorrect }),
    })),
  };
}

function setupQuizSocket(io) {
  io.on('connection', (socket) => {
    socket.on('join-room', async ({ roomCode, participantId, role }) => {
      const code = roomCode?.trim().toUpperCase();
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
        socket.emit('error', { message: 'Комната не найдена' });
        return;
      }

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.participantId = participantId;
      socket.data.role = role;

      const currentQuestion =
        session.currentQuestionIndex >= 0
          ? session.quiz.questions[session.currentQuestionIndex]
          : null;

      socket.emit('room-state', {
        sessionId: session.id,
        status: session.status,
        currentQuestionIndex: session.currentQuestionIndex,
        questionCount: session.quiz.questions.length,
        currentQuestion: currentQuestion
          ? formatQuestionForClient(currentQuestion)
          : null,
        participants: session.participants.map((p) => ({
          id: p.id,
          displayName: p.displayName,
          totalScore: p.totalScore,
        })),
      });

      socket.to(code).emit('participant-joined', {
        participantCount: session.participants.length,
      });
    });

    socket.on('start-quiz', async ({ roomCode }) => {
      const code = roomCode?.trim().toUpperCase();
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
        },
      });

      if (!session || session.status !== 'WAITING') return;

      await prisma.quizSession.update({
        where: { id: session.id },
        data: { status: 'ACTIVE', startedAt: new Date(), currentQuestionIndex: 0 },
      });

      const question = session.quiz.questions[0];
      await prisma.sessionQuestion.create({
        data: {
          sessionId: session.id,
          questionId: question.id,
          questionIndex: 0,
          shownAt: new Date(),
        },
      });

      io.to(code).emit('quiz-started', {
        currentQuestionIndex: 0,
        question: formatQuestionForClient(question),
      });
    });

    socket.on('next-question', async ({ roomCode }) => {
      const code = roomCode?.trim().toUpperCase();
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
        },
      });

      if (!session || session.status !== 'ACTIVE') return;

      const prevIndex = session.currentQuestionIndex;
      if (prevIndex >= 0) {
        const prevSq = await prisma.sessionQuestion.findFirst({
          where: { sessionId: session.id, questionIndex: prevIndex },
        });
        if (prevSq && !prevSq.closedAt) {
          await prisma.sessionQuestion.update({
            where: { id: prevSq.id },
            data: { closedAt: new Date() },
          });
        }
      }

      const nextIndex = prevIndex + 1;
      if (nextIndex >= session.quiz.questions.length) {
        await prisma.quizSession.update({
          where: { id: session.id },
          data: { status: 'FINISHED', finishedAt: new Date() },
        });

        const leaderboard = await prisma.participant.findMany({
          where: { sessionId: session.id },
          orderBy: { totalScore: 'desc' },
        });

        io.to(code).emit('quiz-finished', {
          leaderboard: leaderboard.map((p) => ({
            id: p.id,
            displayName: p.displayName,
            totalScore: p.totalScore,
          })),
        });
        return;
      }

      await prisma.quizSession.update({
        where: { id: session.id },
        data: { currentQuestionIndex: nextIndex },
      });

      const question = session.quiz.questions[nextIndex];
      await prisma.sessionQuestion.create({
        data: {
          sessionId: session.id,
          questionId: question.id,
          questionIndex: nextIndex,
          shownAt: new Date(),
        },
      });

      io.to(code).emit('question-changed', {
        currentQuestionIndex: nextIndex,
        question: formatQuestionForClient(question),
      });
    });

    socket.on('show-answer', async ({ roomCode }) => {
      const code = roomCode?.trim().toUpperCase();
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
        },
      });

      if (!session || session.currentQuestionIndex < 0) return;

      const question = session.quiz.questions[session.currentQuestionIndex];
      const sq = await prisma.sessionQuestion.findFirst({
        where: {
          sessionId: session.id,
          questionIndex: session.currentQuestionIndex,
        },
      });
      if (sq && !sq.closedAt) {
        await prisma.sessionQuestion.update({
          where: { id: sq.id },
          data: { closedAt: new Date() },
        });
      }

      io.to(code).emit('answer-revealed', {
        question: formatQuestionForClient(question, false),
      });
    });

    socket.on('submit-answer', async ({ roomCode, participantId, selectedOptionIds }) => {
      const code = roomCode?.trim().toUpperCase();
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
        },
      });

      if (!session || session.status !== 'ACTIVE' || session.currentQuestionIndex < 0) {
        socket.emit('answer-result', { error: 'Ответы не принимаются' });
        return;
      }

      const sq = await prisma.sessionQuestion.findFirst({
        where: {
          sessionId: session.id,
          questionIndex: session.currentQuestionIndex,
        },
      });

      if (!sq || sq.closedAt) {
        socket.emit('answer-result', { error: 'Время на ответ истекло' });
        return;
      }

      const existing = await prisma.userAnswer.findUnique({
        where: {
          participantId_sessionQuestionId: {
            participantId,
            sessionQuestionId: sq.id,
          },
        },
      });
      if (existing) {
        socket.emit('answer-result', { error: 'Ответ уже отправлен' });
        return;
      }

      const question = session.quiz.questions[session.currentQuestionIndex];
      const { isCorrect, pointsEarned } = calculateScore(question, selectedOptionIds);

      await prisma.userAnswer.create({
        data: {
          participantId,
          sessionQuestionId: sq.id,
          selectedOptionIds: JSON.stringify(selectedOptionIds),
          isCorrect,
          pointsEarned,
        },
      });

      await prisma.participant.update({
        where: { id: participantId },
        data: { totalScore: { increment: pointsEarned } },
      });

      const participant = await prisma.participant.findUnique({
        where: { id: participantId },
      });

      socket.emit('answer-result', {
        isCorrect,
        pointsEarned,
        totalScore: participant.totalScore,
      });

      const leaderboard = await prisma.participant.findMany({
        where: { sessionId: session.id },
        orderBy: { totalScore: 'desc' },
        take: 10,
      });

      io.to(code).emit('leaderboard-update', {
        leaderboard: leaderboard.map((p) => ({
          id: p.id,
          displayName: p.displayName,
          totalScore: p.totalScore,
        })),
      });
    });

    socket.on('finish-quiz', async ({ roomCode }) => {
      const code = roomCode?.trim().toUpperCase();
      const session = await prisma.quizSession.findUnique({
        where: { roomCode: code },
      });
      if (!session) return;

      await prisma.quizSession.update({
        where: { id: session.id },
        data: { status: 'FINISHED', finishedAt: new Date() },
      });

      const leaderboard = await prisma.participant.findMany({
        where: { sessionId: session.id },
        orderBy: { totalScore: 'desc' },
      });

      io.to(code).emit('quiz-finished', {
        leaderboard: leaderboard.map((p) => ({
          id: p.id,
          displayName: p.displayName,
          totalScore: p.totalScore,
        })),
      });
    });

    socket.on('disconnect', () => {
      // room cleanup handled by socket.io rooms
    });
  });
}

module.exports = { setupQuizSocket };
