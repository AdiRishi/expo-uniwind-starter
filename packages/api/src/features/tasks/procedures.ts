import { DateTime, Effect } from "effect";

import { createTaskSchema, taskIdSchema, updateTaskSchema, type Task } from "@repo/contracts";

import { publicProcedure, router } from "../../trpc";
import { TaskRepo } from "./service";

export const tasksRouter = router({
  list: publicProcedure.query(({ ctx }) => ctx.run(TaskRepo.use((repo) => repo.list))),

  create: publicProcedure.input(createTaskSchema).mutation(({ ctx, input }) =>
    ctx.run(
      Effect.gen(function* () {
        const repo = yield* TaskRepo;
        const now = yield* DateTime.now;
        const task: Task = {
          id: crypto.randomUUID(),
          title: input.title,
          notes: input.notes ?? "",
          priority: input.priority ?? "normal",
          completed: false,
          createdAt: DateTime.formatIso(now),
        };
        yield* repo.insert(task);
        return task;
      }),
    ),
  ),

  update: publicProcedure.input(updateTaskSchema).mutation(({ ctx, input }) =>
    ctx.run(
      TaskRepo.use((repo) =>
        repo.update(input.id, {
          ...(input.title !== undefined ? { title: input.title } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
          ...(input.priority !== undefined ? { priority: input.priority } : {}),
        }),
      ),
    ),
  ),

  toggle: publicProcedure
    .input(taskIdSchema)
    .mutation(({ ctx, input }) => ctx.run(TaskRepo.use((repo) => repo.toggle(input.id)))),

  remove: publicProcedure
    .input(taskIdSchema)
    .mutation(({ ctx, input }) => ctx.run(TaskRepo.use((repo) => repo.remove(input.id)))),

  clearCompleted: publicProcedure.mutation(({ ctx }) => ctx.run(TaskRepo.use((repo) => repo.removeCompleted))),
});
