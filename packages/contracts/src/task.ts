import { z } from "zod";

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, "Title is required"),
});

export const taskIdSchema = z.object({
  id: z.string(),
});

export type CreateTaskInput = z.infer<typeof createTaskSchema>;

export type Task = {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
};
