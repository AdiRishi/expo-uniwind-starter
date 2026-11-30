import { z } from "zod";

export const taskPrioritySchema = z.enum(["low", "normal", "high"]);

export type TaskPriority = z.infer<typeof taskPrioritySchema>;

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
  notes: z.string().max(1000, "Notes must be 1,000 characters or less").optional(),
  priority: taskPrioritySchema.optional(),
});

export const updateTaskSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1, "Title is required").optional(),
  notes: z.string().max(1000, "Notes must be 1,000 characters or less").optional(),
  priority: taskPrioritySchema.optional(),
});

export const taskIdSchema = z.object({
  id: z.string(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export type Task = {
  id: string;
  title: string;
  notes: string;
  priority: TaskPriority;
  completed: boolean;
  createdAt: string;
};
