import { EventType, ItemStatus, PriorityLevel, type Prisma } from "@prisma/client";
import { z } from "zod";

import { prisma } from "@/lib/db";
import {
  assignmentCreateSchema,
  assignmentUpdateSchema,
  calendarEventCreateSchema,
  calendarEventUpdateSchema,
  courseCreateSchema,
  courseUpdateSchema,
  examCreateSchema,
  examUpdateSchema
} from "@/lib/validation";

type FieldErrors = Record<string, string[] | undefined>;

export type MutationError = {
  code: "VALIDATION_ERROR" | "NOT_FOUND" | "CONFLICT" | "INTERNAL_ERROR";
  message: string;
  fieldErrors?: FieldErrors;
};

export type MutationResult<T> = { ok: true; data: T } | { ok: false; error: MutationError };

const entityIdSchema = z.string().trim().min(1, "ID is required.");
const deleteSchema = z.object({ id: entityIdSchema });

function validationError(error: z.ZodError): MutationResult<never> {
  return {
    ok: false,
    error: {
      code: "VALIDATION_ERROR",
      message: "One or more fields are invalid.",
      fieldErrors: error.flatten().fieldErrors
    }
  };
}

type ParseResult<T> = { ok: true; data: T } | { ok: false; error: MutationError };

function parseWithSchema<S extends z.ZodTypeAny>(schema: S, input: unknown): ParseResult<z.infer<S>> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  return { ok: true, data: parsed.data };
}

function parseUpdateWithId<S extends z.ZodTypeAny>(
  schema: S,
  input: unknown
): ParseResult<{ id: string } & z.infer<S>> {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "One or more fields are invalid."
      }
    };
  }

  const data = input as Record<string, unknown>;
  const idParsed = entityIdSchema.safeParse(data.id);
  if (!idParsed.success) return validationError(idParsed.error);

  const updatePayload = Object.fromEntries(Object.entries(data).filter(([key]) => key !== "id"));
  const payloadParsed = schema.safeParse(updatePayload);
  if (!payloadParsed.success) return validationError(payloadParsed.error);

  return {
    ok: true,
    data: {
      id: idParsed.data,
      ...payloadParsed.data
    }
  };
}

function internalError(message = "Unexpected server error."): MutationResult<never> {
  return {
    ok: false,
    error: {
      code: "INTERNAL_ERROR",
      message
    }
  };
}

function notFound(message: string): MutationResult<never> {
  return {
    ok: false,
    error: {
      code: "NOT_FOUND",
      message
    }
  };
}

async function ensureCourseExists(courseId: string): Promise<MutationResult<true>> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { id: true }
  });

  if (!course) {
    return notFound("Course not found for the provided courseId.");
  }

  return { ok: true, data: true };
}

export async function createCourse(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(courseCreateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const created = await prisma.course.create({
      data: {
        name: data.name,
        color: data.color ?? "#6d7cff",
        term: data.term ?? null,
        notes: data.notes ?? null,
        sortOrder: data.sortOrder ?? 0
      },
      select: { id: true }
    });

    return { ok: true, data: created };
  } catch {
    return internalError();
  }
}

export async function updateCourse(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseUpdateWithId(courseUpdateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.course.findUnique({
      where: { id: data.id },
      select: { id: true }
    });
    if (!existing) return notFound("Course not found.");

    const updateData: Prisma.CourseUpdateInput = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.color !== undefined) updateData.color = data.color;
    if (data.term !== undefined) updateData.term = data.term;
    if (data.notes !== undefined) updateData.notes = data.notes;
    if (data.sortOrder !== undefined) updateData.sortOrder = data.sortOrder;

    const updated = await prisma.course.update({
      where: { id: data.id },
      data: updateData,
      select: { id: true }
    });

    return { ok: true, data: updated };
  } catch {
    return internalError();
  }
}

export async function deleteCourse(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(deleteSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.course.findUnique({
      where: { id: data.id },
      select: { id: true }
    });
    if (!existing) return notFound("Course not found.");

    await prisma.course.delete({ where: { id: data.id } });
    return { ok: true, data: { id: data.id } };
  } catch {
    return internalError();
  }
}

export async function createAssignment(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(assignmentCreateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const courseCheck = await ensureCourseExists(data.courseId);
    if (!courseCheck.ok) return courseCheck;

    const created = await prisma.assignment.create({
      data: {
        courseId: data.courseId,
        title: data.title,
        description: data.description ?? null,
        dueAt: data.dueAt,
        priority: data.priority ?? PriorityLevel.MEDIUM,
        status: data.status ?? ItemStatus.TODO,
        estimatedMinutes: data.estimatedMinutes ?? null,
        reminderOffset: data.reminderOffset ?? 60
      },
      select: { id: true }
    });

    return { ok: true, data: created };
  } catch {
    return internalError();
  }
}

export async function updateAssignment(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseUpdateWithId(assignmentUpdateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.assignment.findUnique({
      where: { id: data.id },
      select: { id: true }
    });
    if (!existing) return notFound("Assignment not found.");

    if (data.courseId) {
      const courseCheck = await ensureCourseExists(data.courseId);
      if (!courseCheck.ok) return courseCheck;
    }

    const updateData: Prisma.AssignmentUpdateInput = {};
    if (data.courseId !== undefined) updateData.course = { connect: { id: data.courseId } };
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.dueAt !== undefined) updateData.dueAt = data.dueAt;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.estimatedMinutes !== undefined) updateData.estimatedMinutes = data.estimatedMinutes;
    if (data.reminderOffset !== undefined) updateData.reminderOffset = data.reminderOffset;

    const updated = await prisma.assignment.update({
      where: { id: data.id },
      data: updateData,
      select: { id: true }
    });

    return { ok: true, data: updated };
  } catch {
    return internalError();
  }
}

export async function deleteAssignment(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(deleteSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.assignment.findUnique({
      where: { id: data.id },
      select: { id: true }
    });
    if (!existing) return notFound("Assignment not found.");

    await prisma.assignment.delete({ where: { id: data.id } });
    return { ok: true, data: { id: data.id } };
  } catch {
    return internalError();
  }
}

export async function createExam(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(examCreateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const courseCheck = await ensureCourseExists(data.courseId);
    if (!courseCheck.ok) return courseCheck;

    const created = await prisma.exam.create({
      data: {
        courseId: data.courseId,
        title: data.title,
        description: data.description ?? null,
        startsAt: data.startsAt,
        endsAt: data.endsAt ?? null,
        location: data.location ?? null,
        priority: data.priority ?? PriorityLevel.HIGH,
        reminderOffset: data.reminderOffset ?? 1440
      },
      select: { id: true }
    });

    return { ok: true, data: created };
  } catch {
    return internalError();
  }
}

export async function updateExam(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseUpdateWithId(examUpdateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.exam.findUnique({
      where: { id: data.id },
      select: { id: true, startsAt: true, endsAt: true }
    });
    if (!existing) return notFound("Exam not found.");

    if (data.courseId) {
      const courseCheck = await ensureCourseExists(data.courseId);
      if (!courseCheck.ok) return courseCheck;
    }

    const startsAt = data.startsAt ?? existing.startsAt;
    const endsAt = data.endsAt === undefined ? existing.endsAt : data.endsAt;
    if (endsAt && endsAt < startsAt) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Exam end date must be on or after the start date.",
          fieldErrors: { endsAt: ["Exam end date must be on or after the start date."] }
        }
      };
    }

    const updateData: Prisma.ExamUpdateInput = {};
    if (data.courseId !== undefined) updateData.course = { connect: { id: data.courseId } };
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.startsAt !== undefined) updateData.startsAt = data.startsAt;
    if (data.endsAt !== undefined) updateData.endsAt = data.endsAt;
    if (data.location !== undefined) updateData.location = data.location;
    if (data.priority !== undefined) updateData.priority = data.priority;
    if (data.reminderOffset !== undefined) updateData.reminderOffset = data.reminderOffset;

    const updated = await prisma.exam.update({
      where: { id: data.id },
      data: updateData,
      select: { id: true }
    });

    return { ok: true, data: updated };
  } catch {
    return internalError();
  }
}

export async function deleteExam(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(deleteSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.exam.findUnique({
      where: { id: data.id },
      select: { id: true }
    });
    if (!existing) return notFound("Exam not found.");

    await prisma.exam.delete({ where: { id: data.id } });
    return { ok: true, data: { id: data.id } };
  } catch {
    return internalError();
  }
}

export async function createCalendarEvent(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(calendarEventCreateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const created = await prisma.calendarEvent.create({
      data: {
        title: data.title,
        description: data.description ?? null,
        startsAt: data.startsAt,
        endsAt: data.endsAt ?? null,
        type: data.type ?? EventType.SCHOOL,
        priority: data.priority ?? PriorityLevel.MEDIUM
      },
      select: { id: true }
    });

    return { ok: true, data: created };
  } catch {
    return internalError();
  }
}

export async function updateCalendarEvent(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseUpdateWithId(calendarEventUpdateSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.calendarEvent.findUnique({
      where: { id: data.id },
      select: { id: true, startsAt: true, endsAt: true }
    });
    if (!existing) return notFound("Calendar event not found.");

    const startsAt = data.startsAt ?? existing.startsAt;
    const endsAt = data.endsAt === undefined ? existing.endsAt : data.endsAt;
    if (endsAt && endsAt < startsAt) {
      return {
        ok: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Event end date must be on or after the start date.",
          fieldErrors: { endsAt: ["Event end date must be on or after the start date."] }
        }
      };
    }

    const updateData: Prisma.CalendarEventUpdateInput = {};
    if (data.title !== undefined) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.startsAt !== undefined) updateData.startsAt = data.startsAt;
    if (data.endsAt !== undefined) updateData.endsAt = data.endsAt;
    if (data.type !== undefined) updateData.type = data.type;
    if (data.priority !== undefined) updateData.priority = data.priority;

    const updated = await prisma.calendarEvent.update({
      where: { id: data.id },
      data: updateData,
      select: { id: true }
    });

    return { ok: true, data: updated };
  } catch {
    return internalError();
  }
}

export async function deleteCalendarEvent(input: unknown): Promise<MutationResult<{ id: string }>> {
  const parsed = parseWithSchema(deleteSchema, input);
  if (!parsed.ok) return parsed;

  try {
    const { data } = parsed;
    const existing = await prisma.calendarEvent.findUnique({
      where: { id: data.id },
      select: { id: true }
    });
    if (!existing) return notFound("Calendar event not found.");

    await prisma.calendarEvent.delete({ where: { id: data.id } });
    return { ok: true, data: { id: data.id } };
  } catch {
    return internalError();
  }
}
