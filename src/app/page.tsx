import { getDashboardData, type DashboardCourse, type DashboardItem, type DashboardWeekRow } from "@/lib/dashboard";
import { DashboardCrudPanel } from "@/app/ui/dashboard-crud-panel";

export const dynamic = "force-dynamic";

function priorityClass(priority: string) {
  return `priority priority-${priority.toLowerCase()}`;
}

function priorityLabel(priority: string) {
  if (priority === "HIGH") return "High";
  if (priority === "LOW") return "Low";
  return "Medium";
}

function dayLabel(dayOfWeek: number) {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][dayOfWeek] ?? "Unknown";
}

function formatDateTime(value: Date) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(value);
}

function renderNextItem(item: DashboardItem | null) {
  if (!item) return "Nothing queued";

  return `${item.kind} · ${formatDateTime(item.startsAt)}`;
}

function buildWeekRows(rows: DashboardWeekRow[]) {
  const grouped = new Map<number, string[]>();

  for (const row of rows) {
    const items = grouped.get(row.dayOfWeek) ?? [];
    items.push(`${row.courseName} ${row.startTime}`);
    grouped.set(row.dayOfWeek, items);
  }

  return Array.from(grouped.entries())
    .sort(([left], [right]) => left - right)
    .map(([dayOfWeek, items]) => ({ dayOfWeek, items }));
}

export default async function Home() {
  const dashboard = await getDashboardData();

  return (
    <main className="shell dashboard-shell">
      <section className="hero">
        <div>
          <p className="eyebrow">Local-first school calendar</p>
          <h1>Track classes, assignments, and exams on your laptop.</h1>
          <p className="lede">
            The dashboard is backed by SQLite and Prisma, so your school data stays on one machine.
          </p>
        </div>
        <div className="status-card">
          <span className="status-dot" />
          <strong>Running locally</strong>
          <p>No sign-in, no hosting, and no multi-user overhead.</p>
          <div className="stat-list">
            <div>
              <span className="muted">Courses</span>
              <strong>{dashboard.stats.courseCount}</strong>
            </div>
            <div>
              <span className="muted">Assignments</span>
              <strong>{dashboard.stats.assignmentCount}</strong>
            </div>
            <div>
              <span className="muted">Exams</span>
              <strong>{dashboard.stats.examCount}</strong>
            </div>
          </div>
        </div>
      </section>

      <section className="metric-grid">
        <article className="metric-card">
          <span className="muted">Today</span>
          <strong>{dashboard.todaySchedule.length}</strong>
          <p>Classes on the current day.</p>
        </article>
        <article className="metric-card">
          <span className="muted">Upcoming events</span>
          <strong>{dashboard.upcomingEvents.length}</strong>
          <p>Calendar events in the queue.</p>
        </article>
        <article className="metric-card">
          <span className="muted">Active schedules</span>
          <strong>{dashboard.stats.scheduleCount}</strong>
          <p>Recurring sessions that are still enabled.</p>
        </article>
      </section>

      <section className="card section-card">
        <div className="section-head">
          <h2>Courses</h2>
          <span className="muted">Live from SQLite</span>
        </div>

        {dashboard.courses.length === 0 ? (
          <div className="empty-state">
            <p className="muted">No courses yet.</p>
            <strong>Run npm run db:seed to load a starter set of school data.</strong>
          </div>
        ) : (
          <div className="grid grid-3">
            {dashboard.courses.map((course: DashboardCourse) => (
              <article key={course.id} className="card course-card live-course-card">
                <div className="course-accent" style={{ background: course.color }} />
                <p className="muted">Course</p>
                <h2>{course.name}</h2>
                <p className="course-meta">{course.scheduleSummary}</p>
                <p className="pill">{renderNextItem(course.nextItem)}</p>
                {course.term ? <p className="muted course-term">{course.term}</p> : null}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="grid split">
        <article className="card">
          <div className="section-head">
            <h2>Today</h2>
            <span className="muted">Recurring schedule</span>
          </div>

          <div className="stack">
            {dashboard.todaySchedule.length === 0 ? (
              <div className="empty-state compact">
                <strong>No classes scheduled for today.</strong>
                <p className="muted">Add a schedule in Prisma and it will show up here.</p>
              </div>
            ) : (
              dashboard.todaySchedule.map((item) => (
                <div className="task-row" key={item.id}>
                  <div>
                    <strong>{item.courseName}</strong>
                    <p className="muted">{item.startTime} - {item.endTime}</p>
                  </div>
                  <span className="week-item">{item.location ?? "No location"}</span>
                </div>
              ))
            )}
          </div>
        </article>

        <article className="card">
          <div className="section-head">
            <h2>Upcoming</h2>
            <span className="muted">Assignments, exams, and events</span>
          </div>

          <div className="timeline-list">
            {dashboard.upcomingAssignments.slice(0, 3).map((assignment) => (
              <div className="timeline-item" key={assignment.id}>
                <div>
                  <p className="timeline-kicker">Assignment</p>
                  <strong>{assignment.courseName}</strong>
                  <p>{assignment.title}</p>
                </div>
                <div>
                  <span className={priorityClass(assignment.priority)}>{priorityLabel(assignment.priority)}</span>
                  <p className="muted timeline-date">{formatDateTime(assignment.dueAt)}</p>
                </div>
              </div>
            ))}

            {dashboard.upcomingExams.slice(0, 2).map((exam) => (
              <div className="timeline-item" key={exam.id}>
                <div>
                  <p className="timeline-kicker">Exam</p>
                  <strong>{exam.courseName}</strong>
                  <p>{exam.title}</p>
                </div>
                <div>
                  <span className={priorityClass(exam.priority)}>{priorityLabel(exam.priority)}</span>
                  <p className="muted timeline-date">{formatDateTime(exam.startsAt)}</p>
                </div>
              </div>
            ))}

            {dashboard.upcomingEvents.slice(0, 2).map((event) => (
              <div className="timeline-item" key={event.id}>
                <div>
                  <p className="timeline-kicker">Event</p>
                  <strong>{event.title}</strong>
                  <p>{event.description ?? "One-off calendar event"}</p>
                </div>
                <div>
                  <span className="week-item">{event.type}</span>
                  <p className="muted timeline-date">{formatDateTime(event.startsAt)}</p>
                </div>
              </div>
            ))}

            {dashboard.upcomingAssignments.length === 0 &&
            dashboard.upcomingExams.length === 0 &&
            dashboard.upcomingEvents.length === 0 ? (
              <div className="empty-state compact">
                <strong>No upcoming items yet.</strong>
                <p className="muted">Assignments, exams, and events will appear here once you add them.</p>
              </div>
            ) : null}
          </div>
        </article>
      </section>

      <section className="card section-card">
        <div className="section-head">
          <h2>Week view</h2>
          <span className="muted">Recurring schedule</span>
        </div>

        <div className="week-list">
          {buildWeekRows(dashboard.weekRows).map((row) => (
            <div className="week-row" key={row.dayOfWeek}>
              <div className="day-label">{dayLabel(row.dayOfWeek)}</div>
              <div className="week-items">
                {row.items.map((item) => (
                  <span className="week-item" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <DashboardCrudPanel
        initialCourses={dashboard.courses.map((course) => ({
          id: course.id,
          name: course.name,
          color: course.color,
          term: course.term ?? ""
        }))}
        initialAssignments={dashboard.upcomingAssignments.map((assignment) => ({
          id: assignment.id,
          courseId: assignment.courseId,
          title: assignment.title,
          courseName: assignment.courseName,
          dueAt: assignment.dueAt.toISOString().slice(0, 16),
          priority: assignment.priority
        }))}
        initialExams={dashboard.upcomingExams.map((exam) => ({
          id: exam.id,
          courseId: exam.courseId,
          title: exam.title,
          courseName: exam.courseName,
          startsAt: exam.startsAt.toISOString().slice(0, 16),
          priority: exam.priority
        }))}
        initialEvents={dashboard.upcomingEvents.map((event) => ({
          id: event.id,
          title: event.title,
          description: event.description ?? "",
          startsAt: event.startsAt.toISOString().slice(0, 16),
          type: event.type
        }))}
      />
    </main>
  );
}
