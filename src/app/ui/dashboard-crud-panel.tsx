"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import {
  createAssignmentAction,
  createCalendarEventAction,
  createCourseAction,
  createExamAction,
  deleteAssignmentAction,
  deleteCalendarEventAction,
  deleteCourseAction,
  deleteExamAction,
  updateAssignmentAction,
  updateCalendarEventAction,
  updateCourseAction,
  updateExamAction
} from "@/app/actions";

type Priority = "LOW" | "MEDIUM" | "HIGH";
type EventType = "SCHOOL" | "PERSONAL";

type CourseFormItem = {
  id: string;
  name: string;
  color: string;
  term: string;
};

type AssignmentFormItem = {
  id: string;
  courseId: string;
  courseName: string;
  title: string;
  dueAt: string;
  priority: Priority;
};

type ExamFormItem = {
  id: string;
  courseId: string;
  courseName: string;
  title: string;
  startsAt: string;
  priority: Priority;
};

type EventFormItem = {
  id: string;
  title: string;
  description: string;
  startsAt: string;
  type: EventType;
};

type DashboardCrudPanelProps = {
  initialCourses: CourseFormItem[];
  initialAssignments: AssignmentFormItem[];
  initialExams: ExamFormItem[];
  initialEvents: EventFormItem[];
};

const priorityOptions: Priority[] = ["LOW", "MEDIUM", "HIGH"];
const eventTypeOptions: EventType[] = ["SCHOOL", "PERSONAL"];

export function DashboardCrudPanel({
  initialCourses,
  initialAssignments,
  initialExams,
  initialEvents
}: DashboardCrudPanelProps) {
  const router = useRouter();
  const [courses, setCourses] = useState(initialCourses);
  const [assignments, setAssignments] = useState(initialAssignments);
  const [exams, setExams] = useState(initialExams);
  const [events, setEvents] = useState(initialEvents);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [newCourse, setNewCourse] = useState({ name: "", color: "#6d7cff", term: "" });
  const [newAssignment, setNewAssignment] = useState({ courseId: "", title: "", dueAt: "", priority: "MEDIUM" as Priority });
  const [newExam, setNewExam] = useState({ courseId: "", title: "", startsAt: "", priority: "HIGH" as Priority });
  const [newEvent, setNewEvent] = useState({ title: "", description: "", startsAt: "", type: "SCHOOL" as EventType });

  const [editingCourseId, setEditingCourseId] = useState<string | null>(null);
  const [editingAssignmentId, setEditingAssignmentId] = useState<string | null>(null);
  const [editingExamId, setEditingExamId] = useState<string | null>(null);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const firstCourseId = courses[0]?.id ?? "";
  const courseNameById = useMemo(() => new Map(courses.map((course) => [course.id, course.name])), [courses]);

  function withError(message: string) {
    setErrorMessage(message);
  }

  async function handleCreateCourse(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newCourse.name.trim()) return;

    const result = await createCourseAction({
      name: newCourse.name.trim(),
      color: newCourse.color || "#6d7cff",
      term: newCourse.term.trim() || null
    });
    if (!result.ok) return withError(result.error.message);

    setErrorMessage(null);
    setCourses((current) => [
      ...current,
      { id: result.data.id, name: newCourse.name.trim(), color: newCourse.color || "#6d7cff", term: newCourse.term.trim() }
    ]);
    setNewCourse({ name: "", color: "#6d7cff", term: "" });
    router.refresh();
  }

  async function handleCreateAssignment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newAssignment.title.trim() || !newAssignment.courseId || !newAssignment.dueAt) return;

    const result = await createAssignmentAction({
      courseId: newAssignment.courseId,
      title: newAssignment.title.trim(),
      dueAt: newAssignment.dueAt,
      priority: newAssignment.priority
    });
    if (!result.ok) return withError(result.error.message);

    setErrorMessage(null);
    setAssignments((current) => [
      ...current,
      {
        id: result.data.id,
        title: newAssignment.title.trim(),
        courseId: newAssignment.courseId,
        courseName: courseNameById.get(newAssignment.courseId) ?? "Unknown course",
        dueAt: newAssignment.dueAt,
        priority: newAssignment.priority
      }
    ]);
    setNewAssignment({ courseId: firstCourseId, title: "", dueAt: "", priority: "MEDIUM" });
    router.refresh();
  }

  async function handleCreateExam(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newExam.title.trim() || !newExam.courseId || !newExam.startsAt) return;

    const result = await createExamAction({
      courseId: newExam.courseId,
      title: newExam.title.trim(),
      startsAt: newExam.startsAt,
      priority: newExam.priority
    });
    if (!result.ok) return withError(result.error.message);

    setErrorMessage(null);
    setExams((current) => [
      ...current,
      {
        id: result.data.id,
        title: newExam.title.trim(),
        courseId: newExam.courseId,
        courseName: courseNameById.get(newExam.courseId) ?? "Unknown course",
        startsAt: newExam.startsAt,
        priority: newExam.priority
      }
    ]);
    setNewExam({ courseId: firstCourseId, title: "", startsAt: "", priority: "HIGH" });
    router.refresh();
  }

  async function handleCreateEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!newEvent.title.trim() || !newEvent.startsAt) return;

    const result = await createCalendarEventAction({
      title: newEvent.title.trim(),
      description: newEvent.description.trim() || null,
      startsAt: newEvent.startsAt,
      type: newEvent.type
    });
    if (!result.ok) return withError(result.error.message);

    setErrorMessage(null);
    setEvents((current) => [
      ...current,
      {
        id: result.data.id,
        title: newEvent.title.trim(),
        description: newEvent.description.trim(),
        startsAt: newEvent.startsAt,
        type: newEvent.type
      }
    ]);
    setNewEvent({ title: "", description: "", startsAt: "", type: "SCHOOL" });
    router.refresh();
  }

  return (
    <section className="card section-card">
      <div className="section-head">
        <h2>Manage data</h2>
        <span className="muted">Create, edit, and delete records</span>
      </div>

      {errorMessage ? <p className="muted">{errorMessage}</p> : null}

      <div className="crud-grid">
        <section className="crud-block">
          <h3>Courses</h3>
          <form className="crud-form" onSubmit={handleCreateCourse}>
            <label>
              Name
              <input
                required
                value={newCourse.name}
                onChange={(event) => setNewCourse((current) => ({ ...current, name: event.target.value }))}
              />
            </label>
            <label>
              Color
              <input
                type="color"
                value={newCourse.color}
                onChange={(event) => setNewCourse((current) => ({ ...current, color: event.target.value }))}
              />
            </label>
            <label>
              Term
              <input
                value={newCourse.term}
                onChange={(event) => setNewCourse((current) => ({ ...current, term: event.target.value }))}
              />
            </label>
            <button type="submit">Add course</button>
          </form>
          <div className="crud-list">
            {courses.map((course) => {
              const isEditing = editingCourseId === course.id;

              return (
                <article key={course.id} className="crud-item">
                  {isEditing ? (
                    <form
                      className="crud-form"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const result = await updateCourseAction({
                          id: course.id,
                          name: course.name.trim(),
                          color: course.color,
                          term: course.term.trim() || null
                        });
                        if (!result.ok) return withError(result.error.message);

                        setErrorMessage(null);
                        setEditingCourseId(null);
                        router.refresh();
                      }}
                    >
                      <label>
                        Name
                        <input
                          required
                          value={course.name}
                          onChange={(event) =>
                            setCourses((current) =>
                              current.map((item) => (item.id === course.id ? { ...item, name: event.target.value } : item))
                            )
                          }
                        />
                      </label>
                      <label>
                        Color
                        <input
                          type="color"
                          value={course.color}
                          onChange={(event) =>
                            setCourses((current) =>
                              current.map((item) => (item.id === course.id ? { ...item, color: event.target.value } : item))
                            )
                          }
                        />
                      </label>
                      <label>
                        Term
                        <input
                          value={course.term}
                          onChange={(event) =>
                            setCourses((current) =>
                              current.map((item) => (item.id === course.id ? { ...item, term: event.target.value } : item))
                            )
                          }
                        />
                      </label>
                      <div className="crud-actions">
                        <button type="submit">Save</button>
                        <button type="button" className="button-secondary" onClick={() => setEditingCourseId(null)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div>
                        <strong>{course.name}</strong>
                        <p className="muted">{course.term || "No term set"}</p>
                      </div>
                      <div className="crud-actions">
                        <button type="button" className="button-secondary" onClick={() => setEditingCourseId(course.id)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="button-danger"
                          onClick={async () => {
                            const result = await deleteCourseAction({ id: course.id });
                            if (!result.ok) return withError(result.error.message);

                            setErrorMessage(null);
                            setCourses((current) => current.filter((item) => item.id !== course.id));
                            setAssignments((current) => current.filter((item) => item.courseId !== course.id));
                            setExams((current) => current.filter((item) => item.courseId !== course.id));
                            router.refresh();
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="crud-block">
          <h3>Assignments</h3>
          <form className="crud-form" onSubmit={handleCreateAssignment}>
            <label>
              Course
              <select
                required
                value={newAssignment.courseId}
                onChange={(event) => setNewAssignment((current) => ({ ...current, courseId: event.target.value }))}
              >
                <option value="">Select course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input
                required
                value={newAssignment.title}
                onChange={(event) => setNewAssignment((current) => ({ ...current, title: event.target.value }))}
              />
            </label>
            <label>
              Due at
              <input
                required
                type="datetime-local"
                value={newAssignment.dueAt}
                onChange={(event) => setNewAssignment((current) => ({ ...current, dueAt: event.target.value }))}
              />
            </label>
            <label>
              Priority
              <select
                value={newAssignment.priority}
                onChange={(event) =>
                  setNewAssignment((current) => ({ ...current, priority: event.target.value as Priority }))
                }
              >
                {priorityOptions.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Add assignment</button>
          </form>
          <div className="crud-list">
            {assignments.map((assignment) => {
              const isEditing = editingAssignmentId === assignment.id;

              return (
                <article key={assignment.id} className="crud-item">
                  {isEditing ? (
                    <form
                      className="crud-form"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const result = await updateAssignmentAction({
                          id: assignment.id,
                          courseId: assignment.courseId,
                          title: assignment.title.trim(),
                          dueAt: assignment.dueAt,
                          priority: assignment.priority
                        });
                        if (!result.ok) return withError(result.error.message);

                        setErrorMessage(null);
                        setEditingAssignmentId(null);
                        setAssignments((current) =>
                          current.map((item) =>
                            item.id === assignment.id
                              ? {
                                  ...item,
                                  courseName: courseNameById.get(item.courseId) ?? item.courseName
                                }
                              : item
                          )
                        );
                        router.refresh();
                      }}
                    >
                      <label>
                        Course
                        <select
                          value={assignment.courseId}
                          onChange={(event) =>
                            setAssignments((current) =>
                              current.map((item) =>
                                item.id === assignment.id ? { ...item, courseId: event.target.value } : item
                              )
                            )
                          }
                        >
                          {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                              {course.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Title
                        <input
                          required
                          value={assignment.title}
                          onChange={(event) =>
                            setAssignments((current) =>
                              current.map((item) =>
                                item.id === assignment.id ? { ...item, title: event.target.value } : item
                              )
                            )
                          }
                        />
                      </label>
                      <label>
                        Due at
                        <input
                          required
                          type="datetime-local"
                          value={assignment.dueAt}
                          onChange={(event) =>
                            setAssignments((current) =>
                              current.map((item) =>
                                item.id === assignment.id ? { ...item, dueAt: event.target.value } : item
                              )
                            )
                          }
                        />
                      </label>
                      <label>
                        Priority
                        <select
                          value={assignment.priority}
                          onChange={(event) =>
                            setAssignments((current) =>
                              current.map((item) =>
                                item.id === assignment.id
                                  ? { ...item, priority: event.target.value as Priority }
                                  : item
                              )
                            )
                          }
                        >
                          {priorityOptions.map((priority) => (
                            <option key={priority} value={priority}>
                              {priority}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="crud-actions">
                        <button type="submit">Save</button>
                        <button
                          type="button"
                          className="button-secondary"
                          onClick={() => setEditingAssignmentId(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div>
                        <strong>{assignment.title}</strong>
                        <p className="muted">
                          {courseNameById.get(assignment.courseId) ?? assignment.courseName} · {assignment.dueAt.replace("T", " ")}
                        </p>
                      </div>
                      <div className="crud-actions">
                        <button
                          type="button"
                          className="button-secondary"
                          onClick={() => setEditingAssignmentId(assignment.id)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className="button-danger"
                          onClick={async () => {
                            const result = await deleteAssignmentAction({ id: assignment.id });
                            if (!result.ok) return withError(result.error.message);

                            setErrorMessage(null);
                            setAssignments((current) => current.filter((item) => item.id !== assignment.id));
                            router.refresh();
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="crud-block">
          <h3>Exams</h3>
          <form className="crud-form" onSubmit={handleCreateExam}>
            <label>
              Course
              <select
                required
                value={newExam.courseId}
                onChange={(event) => setNewExam((current) => ({ ...current, courseId: event.target.value }))}
              >
                <option value="">Select course</option>
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Title
              <input
                required
                value={newExam.title}
                onChange={(event) => setNewExam((current) => ({ ...current, title: event.target.value }))}
              />
            </label>
            <label>
              Starts at
              <input
                required
                type="datetime-local"
                value={newExam.startsAt}
                onChange={(event) => setNewExam((current) => ({ ...current, startsAt: event.target.value }))}
              />
            </label>
            <label>
              Priority
              <select
                value={newExam.priority}
                onChange={(event) => setNewExam((current) => ({ ...current, priority: event.target.value as Priority }))}
              >
                {priorityOptions.map((priority) => (
                  <option key={priority} value={priority}>
                    {priority}
                  </option>
                ))}
              </select>
            </label>
            <button type="submit">Add exam</button>
          </form>
          <div className="crud-list">
            {exams.map((exam) => {
              const isEditing = editingExamId === exam.id;

              return (
                <article key={exam.id} className="crud-item">
                  {isEditing ? (
                    <form
                      className="crud-form"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const result = await updateExamAction({
                          id: exam.id,
                          courseId: exam.courseId,
                          title: exam.title.trim(),
                          startsAt: exam.startsAt,
                          priority: exam.priority
                        });
                        if (!result.ok) return withError(result.error.message);

                        setErrorMessage(null);
                        setEditingExamId(null);
                        setExams((current) =>
                          current.map((item) =>
                            item.id === exam.id
                              ? {
                                  ...item,
                                  courseName: courseNameById.get(item.courseId) ?? item.courseName
                                }
                              : item
                          )
                        );
                        router.refresh();
                      }}
                    >
                      <label>
                        Course
                        <select
                          value={exam.courseId}
                          onChange={(event) =>
                            setExams((current) =>
                              current.map((item) => (item.id === exam.id ? { ...item, courseId: event.target.value } : item))
                            )
                          }
                        >
                          {courses.map((course) => (
                            <option key={course.id} value={course.id}>
                              {course.name}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Title
                        <input
                          required
                          value={exam.title}
                          onChange={(event) =>
                            setExams((current) =>
                              current.map((item) => (item.id === exam.id ? { ...item, title: event.target.value } : item))
                            )
                          }
                        />
                      </label>
                      <label>
                        Starts at
                        <input
                          required
                          type="datetime-local"
                          value={exam.startsAt}
                          onChange={(event) =>
                            setExams((current) =>
                              current.map((item) =>
                                item.id === exam.id ? { ...item, startsAt: event.target.value } : item
                              )
                            )
                          }
                        />
                      </label>
                      <label>
                        Priority
                        <select
                          value={exam.priority}
                          onChange={(event) =>
                            setExams((current) =>
                              current.map((item) =>
                                item.id === exam.id ? { ...item, priority: event.target.value as Priority } : item
                              )
                            )
                          }
                        >
                          {priorityOptions.map((priority) => (
                            <option key={priority} value={priority}>
                              {priority}
                            </option>
                          ))}
                        </select>
                      </label>
                      <div className="crud-actions">
                        <button type="submit">Save</button>
                        <button type="button" className="button-secondary" onClick={() => setEditingExamId(null)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div>
                        <strong>{exam.title}</strong>
                        <p className="muted">
                          {courseNameById.get(exam.courseId) ?? exam.courseName} · {exam.startsAt.replace("T", " ")}
                        </p>
                      </div>
                      <div className="crud-actions">
                        <button type="button" className="button-secondary" onClick={() => setEditingExamId(exam.id)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="button-danger"
                          onClick={async () => {
                            const result = await deleteExamAction({ id: exam.id });
                            if (!result.ok) return withError(result.error.message);

                            setErrorMessage(null);
                            setExams((current) => current.filter((item) => item.id !== exam.id));
                            router.refresh();
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        <section className="crud-block">
          <h3>Events</h3>
          <form className="crud-form" onSubmit={handleCreateEvent}>
            <label>
              Title
              <input
                required
                value={newEvent.title}
                onChange={(event) => setNewEvent((current) => ({ ...current, title: event.target.value }))}
              />
            </label>
            <label>
              Starts at
              <input
                required
                type="datetime-local"
                value={newEvent.startsAt}
                onChange={(event) => setNewEvent((current) => ({ ...current, startsAt: event.target.value }))}
              />
            </label>
            <label>
              Type
              <select
                value={newEvent.type}
                onChange={(event) => setNewEvent((current) => ({ ...current, type: event.target.value as EventType }))}
              >
                {eventTypeOptions.map((type) => (
                  <option key={type} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Description
              <textarea
                rows={2}
                value={newEvent.description}
                onChange={(event) => setNewEvent((current) => ({ ...current, description: event.target.value }))}
              />
            </label>
            <button type="submit">Add event</button>
          </form>
          <div className="crud-list">
            {events.map((eventItem) => {
              const isEditing = editingEventId === eventItem.id;

              return (
                <article key={eventItem.id} className="crud-item">
                  {isEditing ? (
                    <form
                      className="crud-form"
                      onSubmit={async (event) => {
                        event.preventDefault();
                        const result = await updateCalendarEventAction({
                          id: eventItem.id,
                          title: eventItem.title.trim(),
                          description: eventItem.description.trim() || null,
                          startsAt: eventItem.startsAt,
                          type: eventItem.type
                        });
                        if (!result.ok) return withError(result.error.message);

                        setErrorMessage(null);
                        setEditingEventId(null);
                        router.refresh();
                      }}
                    >
                      <label>
                        Title
                        <input
                          required
                          value={eventItem.title}
                          onChange={(event) =>
                            setEvents((current) =>
                              current.map((item) =>
                                item.id === eventItem.id ? { ...item, title: event.target.value } : item
                              )
                            )
                          }
                        />
                      </label>
                      <label>
                        Starts at
                        <input
                          required
                          type="datetime-local"
                          value={eventItem.startsAt}
                          onChange={(event) =>
                            setEvents((current) =>
                              current.map((item) =>
                                item.id === eventItem.id ? { ...item, startsAt: event.target.value } : item
                              )
                            )
                          }
                        />
                      </label>
                      <label>
                        Type
                        <select
                          value={eventItem.type}
                          onChange={(event) =>
                            setEvents((current) =>
                              current.map((item) =>
                                item.id === eventItem.id ? { ...item, type: event.target.value as EventType } : item
                              )
                            )
                          }
                        >
                          {eventTypeOptions.map((type) => (
                            <option key={type} value={type}>
                              {type}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label>
                        Description
                        <textarea
                          rows={2}
                          value={eventItem.description}
                          onChange={(event) =>
                            setEvents((current) =>
                              current.map((item) =>
                                item.id === eventItem.id ? { ...item, description: event.target.value } : item
                              )
                            )
                          }
                        />
                      </label>
                      <div className="crud-actions">
                        <button type="submit">Save</button>
                        <button type="button" className="button-secondary" onClick={() => setEditingEventId(null)}>
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <div>
                        <strong>{eventItem.title}</strong>
                        <p className="muted">{eventItem.startsAt.replace("T", " ")}</p>
                      </div>
                      <div className="crud-actions">
                        <button type="button" className="button-secondary" onClick={() => setEditingEventId(eventItem.id)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="button-danger"
                          onClick={async () => {
                            const result = await deleteCalendarEventAction({ id: eventItem.id });
                            if (!result.ok) return withError(result.error.message);

                            setErrorMessage(null);
                            setEvents((current) => current.filter((item) => item.id !== eventItem.id));
                            router.refresh();
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </div>
    </section>
  );
}
