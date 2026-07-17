const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  const organizerPassword = await bcrypt.hash('organizer1', 10);
  const participantPassword = await bcrypt.hash('participant1', 10);

  const organizer = await prisma.user.upsert({
    where: { email: 'organizer@quiz.live' },
    update: {},
    create: {
      email: 'organizer@quiz.live',
      passwordHash: organizerPassword,
      name: 'Организатор',
      role: 'ORGANIZER',
    },
  });

  const participant = await prisma.user.upsert({
    where: { email: 'participant@quiz.live' },
    update: {},
    create: {
      email: 'participant@quiz.live',
      passwordHash: participantPassword,
      name: 'Участник',
      role: 'PARTICIPANT',
    },
  });

  const existingQuiz = await prisma.quiz.findFirst({
    where: { creatorId: organizer.id, title: 'IT-викторина (демо)' },
  });

  if (!existingQuiz) {
    const quiz = await prisma.quiz.create({
      data: {
        creatorId: organizer.id,
        title: 'IT-викторина (демо)',
        description: 'Демонстрационный квиз для тестирования',
        category: 'IT',
        status: 'PUBLISHED',
        questions: {
          create: [
            {
              orderIndex: 0,
              type: 'SINGLE_CHOICE',
              contentType: 'TEXT',
              text: 'Какой язык используется для стилизации веб-страниц?',
              points: 100,
              timeLimitSec: 30,
              answerOptions: {
                create: [
                  { orderIndex: 0, text: 'HTML', isCorrect: false },
                  { orderIndex: 1, text: 'CSS', isCorrect: true },
                  { orderIndex: 2, text: 'JavaScript', isCorrect: false },
                  { orderIndex: 3, text: 'Python', isCorrect: false },
                ],
              },
            },
            {
              orderIndex: 1,
              type: 'SINGLE_CHOICE',
              contentType: 'TEXT',
              text: 'Что означает API?',
              points: 100,
              timeLimitSec: 30,
              answerOptions: {
                create: [
                  { orderIndex: 0, text: 'Application Programming Interface', isCorrect: true },
                  { orderIndex: 1, text: 'Advanced Program Integration', isCorrect: false },
                  { orderIndex: 2, text: 'Automated Process Interaction', isCorrect: false },
                ],
              },
            },
            {
              orderIndex: 2,
              type: 'MULTIPLE_CHOICE',
              contentType: 'TEXT',
              text: 'Какие из перечисленного являются языками программирования?',
              points: 150,
              timeLimitSec: 45,
              answerOptions: {
                create: [
                  { orderIndex: 0, text: 'JavaScript', isCorrect: true },
                  { orderIndex: 1, text: 'HTML', isCorrect: false },
                  { orderIndex: 2, text: 'Python', isCorrect: true },
                  { orderIndex: 3, text: 'CSS', isCorrect: false },
                ],
              },
            },
          ],
        },
      },
    });
    console.log('Demo quiz created:', quiz.title);
  }

  console.log('Seed complete.');
  console.log('Organizer: organizer@quiz.live / organizer1');
  console.log('Participant: participant@quiz.live / participant1');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
