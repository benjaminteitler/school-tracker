import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";

const courseWithRelations = Prisma.validator<Prisma.CourseDefaultArgs>()({
  include: {
    classSchedules: true,
    assignments: true,
    exams: true
  }
});

type PrismaCourse = Prisma.CourseGetPayload<typeof courseWithRelations>;

export type DashboardItem = {
  kind: string;
  startsAt: Date;
};

export type DashboardCourse = {
  id: string;
  name: string;
  color: string;
  term: string | null;
  scheduleSummary: string;
  nextItem: {
    kind: string;
    startsAt: Date;
  } | null;
};

export type DashboardWeekRow = {
  id: string;
  dayOfWeek: number;
  courseName: string;
  startTime: string;
  endTime: string;
  location: string | null;
};

function dayToLabel(dayOfWeek: number) {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dayOfWeek] ?? "Unknown";
}

function formatScheduleSummary(course: PrismaCourse) {
  if (course.classSchedules.length === 0) {
    return "No recurring schedule yet";
  }

  const byTime = new Map<string, number[]>();

  for (const schedule of course.classSchedules) {
    const key = `${schedule.startTime} - ${schedule.endTime}`;
    const days = byTime.get(key) ?? [];
    days.push(schedule.dayOfWeek);
    byTime.set(key, days);
  }

  const [firstRange, firstDays] = Array.from(byTime.entries())[0];
  return `${firstDays.map(dayToLabel).join(" / ")} · ${firstRange}`;
}

function pickNextItem(course: PrismaCourse) {
  const items = [
    ...course.assignments.map((assignment) => ({ kind: "Assignment", startsAt: assignment.dueAt })),
    ...course.exams.map((exam) => ({ kind: "Exam", startsAt: exam.startsAt }))
  ];

  items.sort((left, right) => left.startsAt.getTime() - right.startsAt.getTime());
  return items[0] ?? null;
}

export async function getDashboardData() {
  const now = new Date();

  const [courses, todaySchedule, upcomingAssignments, upcomingExams, upcomingEvents] = await Promise.all([
    prisma.course.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        classSchedules: {
          where: { isActive: true },
          orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }]
        },
        assignments: {
          where: { dueAt: { gte: now }, status: { not: "DONE" } },
          orderBy: { dueAt: "asc" }
        },
        exams: {
          where: { startsAt: { gte: now } },
          orderBy: { startsAt: "asc" }
        }
      }
    }),
    prisma.classSchedule.findMany({
      where: {
        isActive: true,
        dayOfWeek: now.getDay()
      },
      orderBy: [{ startTime: "asc" }],
      include: {
        course: {
          select: {
            name: true,
            color: true
          }
        }
      }
    }),
    prisma.assignment.findMany({
      where: {
        dueAt: { gte: now },
        status: { not: "DONE" }
      },
      orderBy: { dueAt: "asc" },
      include: {
        course: {
          select: {
            name: true,
            color: true
          }
        }
      }
    }),
    prisma.exam.findMany({
      where: {
        startsAt: { gte: now }
      },
      orderBy: { startsAt: "asc" },
      include: {
        course: {
          select: {
            name: true,
            color: true
          }
        }
      }
    }),
    prisma.calendarEvent.findMany({
      where: {
        startsAt: { gte: now }
      },
      orderBy: { startsAt: "asc" }
    })
  ]);

  const dashboardCourses: DashboardCourse[] = courses.map((course) => ({
    id: course.id,
    name: course.name,
    color: course.color,
    term: course.term,
    scheduleSummary: formatScheduleSummary(course),
    nextItem: pickNextItem(course)
  }));

  const weekRows: DashboardWeekRow[] = courses.flatMap((course) =>
    course.classSchedules.map((schedule) => ({
      id: schedule.id,
      dayOfWeek: schedule.dayOfWeek,
      courseName: course.name,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      location: schedule.location
    }))
  );

  return {
    courses: dashboardCourses,
    todaySchedule: todaySchedule.map((schedule) => ({
      id: schedule.id,
      courseName: schedule.course.name,
      color: schedule.course.color,
      startTime: schedule.startTime,
      endTime: schedule.endTime,
      location: schedule.location
    })),
    upcomingAssignments: upcomingAssignments.map((assignment) => ({
      id: assignment.id,
      courseId: assignment.courseId,
      courseName: assignment.course.name,
      title: assignment.title,
      dueAt: assignment.dueAt,
      priority: assignment.priority
    })),
    upcomingExams: upcomingExams.map((exam) => ({
      id: exam.id,
      courseId: exam.courseId,
      courseName: exam.course.name,
      title: exam.title,
      startsAt: exam.startsAt,
      priority: exam.priority
    })),
    upcomingEvents: upcomingEvents.map((event) => ({
      id: event.id,
      title: event.title,
      description: event.description,
      startsAt: event.startsAt,
      type: event.type
    })),
    weekRows,
    stats: {
      courseCount: courses.length,
      assignmentCount: upcomingAssignments.length,
      examCount: upcomingExams.length,
      scheduleCount: weekRows.length
    }
  };
}
