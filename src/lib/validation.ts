import { EventType, ItemStatus, PriorityLevel } from "@prisma/client";
import { z } from "zod";

const cuidSchema = z.string().cuid();
const dateSchema = z.coerce.date();

const optionalText = z
  .string()
  .trim()
  .max(1_000)
  .nullish()
  .transform((value) => {
    if (value == null) {
      return null;
    }

    return value.length > 0 ? value : null;
  });

const optionalShortText = z
  .string()
  .trim()
  .max(120)
  .nullish()
  .transform((value) => {
    if (value == null) {
      return null;
    }

    return value.length > 0 ? value : null;
  });

const optionalColor = z
  .string()
  .trim()
  .regex(/^#[0-9A-Fa-f]{6}$/)
  .optional();

const atLeastOneField = <T extends z.ZodRawShape>(schema: z.ZodObject<T>) =>
  schema.partial().refine((value) => Object.keys(value).length > 0, {
    message: "At least one field must be provided."
  });

export const courseCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  color: optionalColor,
  term: optionalShortText,
  notes: optionalText,
  sortOrder: z.number().int().min(0).optional()
});

export const courseUpdateSchema = atLeastOneField(courseCreateSchema);

export const assignmentCreateSchema = z.object({
  courseId: cuidSchema,
  title: z.string().trim().min(1).max(160),
  description: optionalText,
  dueAt: dateSchema,
  priority: z.nativeEnum(PriorityLevel).optional(),
  status: z.nativeEnum(ItemStatus).optional(),
  estimatedMinutes: z.number().int().positive().optional(),
  reminderOffset: z.number().int().min(0).optional()
});

export const assignmentUpdateSchema = atLeastOneField(assignmentCreateSchema);

const examCreateFields = z.object({
  courseId: cuidSchema,
  title: z.string().trim().min(1).max(160),
  description: optionalText,
  startsAt: dateSchema,
  endsAt: dateSchema.nullish(),
  location: optionalShortText,
  priority: z.nativeEnum(PriorityLevel).optional(),
  reminderOffset: z.number().int().min(0).optional()
});

export const examCreateSchema = examCreateFields.refine(
  (value) => value.endsAt == null || value.endsAt.getTime() >= value.startsAt.getTime(),
  "endsAt must be on or after startsAt."
);

export const examUpdateSchema = atLeastOneField(examCreateFields).refine(
  (value) =>
    value.endsAt == null ||
    value.startsAt == null ||
    value.endsAt.getTime() >= value.startsAt.getTime(),
  "endsAt must be on or after startsAt."
);

const calendarEventFields = z.object({
  title: z.string().trim().min(1).max(160),
  description: optionalText,
  startsAt: dateSchema,
  endsAt: dateSchema.nullish(),
  type: z.nativeEnum(EventType).optional(),
  priority: z.nativeEnum(PriorityLevel).optional()
});

export const calendarEventCreateSchema = calendarEventFields.refine(
  (value) => value.endsAt == null || value.endsAt.getTime() >= value.startsAt.getTime(),
  "endsAt must be on or after startsAt."
);

export const calendarEventUpdateSchema = atLeastOneField(calendarEventFields).refine(
  (value) =>
    value.endsAt == null ||
    value.startsAt == null ||
    value.endsAt.getTime() >= value.startsAt.getTime(),
  "endsAt must be on or after startsAt."
);

export type CourseCreateInput = z.infer<typeof courseCreateSchema>;
export type CourseUpdateInput = z.infer<typeof courseUpdateSchema>;
export type AssignmentCreateInput = z.infer<typeof assignmentCreateSchema>;
export type AssignmentUpdateInput = z.infer<typeof assignmentUpdateSchema>;
export type ExamCreateInput = z.infer<typeof examCreateSchema>;
export type ExamUpdateInput = z.infer<typeof examUpdateSchema>;
export type CalendarEventCreateInput = z.infer<typeof calendarEventCreateSchema>;
export type CalendarEventUpdateInput = z.infer<typeof calendarEventUpdateSchema>;
