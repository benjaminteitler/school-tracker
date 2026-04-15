const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  await prisma.reminderOffset.deleteMany();
  await prisma.calendarEvent.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.assignment.deleteMany();
  await prisma.classSchedule.deleteMany();
  await prisma.course.deleteMany();

  const calculus = await prisma.course.create({
    data: {
      name: "Calculus II",
      color: "#f97316",
      term: "Spring 2026",
      sortOrder: 1,
      classSchedules: {
        create: [
          { dayOfWeek: 1, startTime: "10:00", endTime: "10:50", location: "Room 210" },
          { dayOfWeek: 3, startTime: "10:00", endTime: "10:50", location: "Room 210" },
          { dayOfWeek: 5, startTime: "10:00", endTime: "10:50", location: "Room 210" }
        ]
      }
    }
  });

  const biology = await prisma.course.create({
    data: {
      name: "Biology",
      color: "#22c55e",
      term: "Spring 2026",
      sortOrder: 2,
      classSchedules: {
        create: [
          { dayOfWeek: 2, startTime: "13:30", endTime: "14:45", location: "Lab B" },
          { dayOfWeek: 4, startTime: "13:30", endTime: "14:45", location: "Lab B" }
        ]
      }
    }
  });

  const history = await prisma.course.create({
    data: {
      name: "World History",
      color: "#3b82f6",
      term: "Spring 2026",
      sortOrder: 3,
      classSchedules: {
        create: [
          { dayOfWeek: 1, startTime: "15:00", endTime: "16:15", location: "Room 118" },
          { dayOfWeek: 3, startTime: "15:00", endTime: "16:15", location: "Room 118" }
        ]
      }
    }
  });

  const now = new Date();
  const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  const inFourDays = new Date(now.getTime() + 4 * 24 * 60 * 60 * 1000);
  const inOneWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const inTwoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  await prisma.assignment.createMany({
    data: [
      {
        courseId: calculus.id,
        title: "Homework 4",
        description: "Integration practice and review problems.",
        dueAt: inTwoDays,
        priority: "HIGH",
        status: "TODO",
        estimatedMinutes: 90,
        reminderOffset: 120
      },
      {
        courseId: biology.id,
        title: "Lab report",
        description: "Summarize the week 3 lab findings.",
        dueAt: inFourDays,
        priority: "HIGH",
        status: "IN_PROGRESS",
        estimatedMinutes: 120,
        reminderOffset: 240
      },
      {
        courseId: history.id,
        title: "Essay outline",
        description: "Draft the thesis and section headings.",
        dueAt: inOneWeek,
        priority: "MEDIUM",
        status: "TODO",
        estimatedMinutes: 75,
        reminderOffset: 60
      }
    ]
  });

  await prisma.exam.createMany({
    data: [
      {
        courseId: calculus.id,
        title: "Unit 3 quiz",
        description: "Short quiz on derivatives.",
        startsAt: inOneWeek,
        endsAt: new Date(inOneWeek.getTime() + 60 * 60 * 1000),
        location: "Room 210",
        priority: "HIGH",
        reminderOffset: 1440
      },
      {
        courseId: history.id,
        title: "Midterm",
        description: "Primary sources and short response questions.",
        startsAt: inTwoWeeks,
        endsAt: new Date(inTwoWeeks.getTime() + 90 * 60 * 1000),
        location: "Room 118",
        priority: "HIGH",
        reminderOffset: 2880
      }
    ]
  });

  await prisma.calendarEvent.createMany({
    data: [
      {
        title: "Study block",
        description: "Weekly review for calculus and biology.",
        startsAt: inTwoDays,
        endsAt: new Date(inTwoDays.getTime() + 2 * 60 * 60 * 1000),
        type: "PERSONAL",
        priority: "MEDIUM"
      },
      {
        title: "Office hours",
        description: "Check in with history professor.",
        startsAt: inFourDays,
        endsAt: new Date(inFourDays.getTime() + 45 * 60 * 1000),
        type: "SCHOOL",
        priority: "LOW"
      }
    ]
  });

  console.log("Seeded school tracker demo data.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });