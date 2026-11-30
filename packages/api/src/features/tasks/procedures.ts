import { DateTime, Effect } from "effect";

import { createTaskSchema, taskIdSchema, type Task } from "@repo/contracts";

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
          completed: false,
          createdAt: DateTime.formatIso(now),
        };
        yield* repo.insert(task);
        return task;
      }),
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
