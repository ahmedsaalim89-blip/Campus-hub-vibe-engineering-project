import { z } from "zod";
import { ASSIGNMENT_PRIORITIES, ASSIGNMENT_STATUSES } from "./types";

const uuidSchema = z.string().uuid("Must be a valid UUID");

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max, `Must be at most ${max} characters`)
    .optional()
    .nullable()
    .transform((v) => (v && v.length > 0 ? v : null));

const hexColorSchema = z
  .string()
  .trim()
  .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code (e.g. #4f46e5)")
  .optional()
  .default("#4f46e5");

const isoDateSchema = z
  .string()
  .trim()
  .min(1, "Due date is required")
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: "Due date must be a valid date/time",
  })
  .transform((value) => new Date(value).toISOString());

export const courseCreateSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Course name is required")
    .max(120, "Course name is too long"),
  code: optionalText(30),
  description: optionalText(1000),
  instructor: optionalText(120),
  semester: optionalText(60),
  color: hexColorSchema,
});

export const courseUpdateSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, "Course name cannot be empty")
      .max(120, "Course name is too long")
      .optional(),
    code: optionalText(30),
    description: optionalText(1000),
    instructor: optionalText(120),
    semester: optionalText(60),
    color: z
      .string()
      .trim()
      .regex(/^#[0-9a-fA-F]{6}$/, "Color must be a 6-digit hex code")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const assignmentCreateSchema = z.object({
  course_id: uuidSchema,
  title: z
    .string()
    .trim()
    .min(1, "Assignment title is required")
    .max(180, "Title is too long"),
  description: optionalText(4000),
  due_date: isoDateSchema,
  status: z.enum(ASSIGNMENT_STATUSES).optional().default("Pending"),
  priority: z.enum(ASSIGNMENT_PRIORITIES).optional().default("Medium"),
});

export const assignmentUpdateSchema = z
  .object({
    course_id: uuidSchema.optional(),
    title: z
      .string()
      .trim()
      .min(1, "Assignment title cannot be empty")
      .max(180, "Title is too long")
      .optional(),
    description: optionalText(4000),
    due_date: isoDateSchema.optional(),
    status: z.enum(ASSIGNMENT_STATUSES).optional(),
    priority: z.enum(ASSIGNMENT_PRIORITIES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const noteCreateSchema = z.object({
  course_id: uuidSchema,
  title: z
    .string()
    .trim()
    .min(1, "Note title is required")
    .max(180, "Title is too long"),
  content: z
    .string()
    .trim()
    .min(1, "Note content is required")
    .max(50000, "Note content is too long"),
});

export const noteUpdateSchema = z
  .object({
    course_id: uuidSchema.optional(),
    title: z
      .string()
      .trim()
      .min(1, "Note title cannot be empty")
      .max(180, "Title is too long")
      .optional(),
    content: z
      .string()
      .trim()
      .min(1, "Note content cannot be empty")
      .max(50000, "Note content is too long")
      .optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "Provide at least one field to update",
  });

export const chatRequestSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Message cannot be empty")
    .max(3000, "Message is too long (max 3000 characters)"),
});

export function isValidUuid(value: string): boolean {
  return uuidSchema.safeParse(value).success;
}
