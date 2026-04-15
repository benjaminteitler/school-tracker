"use server";

import { revalidatePath } from "next/cache";

import {
  createAssignment,
  createCalendarEvent,
  createCourse,
  createExam,
  deleteAssignment,
  deleteCalendarEvent,
  deleteCourse,
  deleteExam,
  type MutationResult,
  updateAssignment,
  updateCalendarEvent,
  updateCourse,
  updateExam
} from "@/lib/mutations";

async function withDashboardRevalidation<T>(resultPromise: Promise<MutationResult<T>>) {
  const result = await resultPromise;
  if (result.ok) {
    revalidatePath("/");
  }
  return result;
}

export async function createCourseAction(input: unknown) {
  return withDashboardRevalidation(createCourse(input));
}

export async function updateCourseAction(input: unknown) {
  return withDashboardRevalidation(updateCourse(input));
}

export async function deleteCourseAction(input: unknown) {
  return withDashboardRevalidation(deleteCourse(input));
}

export async function createAssignmentAction(input: unknown) {
  return withDashboardRevalidation(createAssignment(input));
}

export async function updateAssignmentAction(input: unknown) {
  return withDashboardRevalidation(updateAssignment(input));
}

export async function deleteAssignmentAction(input: unknown) {
  return withDashboardRevalidation(deleteAssignment(input));
}

export async function createExamAction(input: unknown) {
  return withDashboardRevalidation(createExam(input));
}

export async function updateExamAction(input: unknown) {
  return withDashboardRevalidation(updateExam(input));
}

export async function deleteExamAction(input: unknown) {
  return withDashboardRevalidation(deleteExam(input));
}

export async function createCalendarEventAction(input: unknown) {
  return withDashboardRevalidation(createCalendarEvent(input));
}

export async function updateCalendarEventAction(input: unknown) {
  return withDashboardRevalidation(updateCalendarEvent(input));
}

export async function deleteCalendarEventAction(input: unknown) {
  return withDashboardRevalidation(deleteCalendarEvent(input));
}
