import { Context, Effect, Layer } from "effect";

import type { Task } from "@repo/contracts";

import { TaskNotFoundError } from "./errors";

export class TaskRepo extends Context.Service<
  TaskRepo,
  {
    /** Every task, newest first. */
    readonly list: Effect.Effect<ReadonlyArray<Task>>;
    insert(task: Task): Effect.Effect<void>;
    toggle(id: string): Effect.Effect<Task, TaskNotFoundError>;
    readonly removeCompleted: Effect.Effect<void>;
  }
>()("@repo/api/features/tasks/TaskRepo") {
  static readonly layerMemory = Layer.effect(
    TaskRepo,
    Effect.sync(() => {
      const tasks = new Map<string, Task>();

      const list = Effect.sync(() => Array.from(tasks.values()).reverse()).pipe(Effect.withSpan("TaskRepo.list"));

      const insert = Effect.fn("TaskRepo.insert")((task: Task) =>
        Effect.sync(() => {
          tasks.set(task.id, task);
        }),
      );

      const toggle = Effect.fn("TaskRepo.toggle")(function* (id: string) {
        const task = tasks.get(id);
        if (task === undefined) {
          return yield* new TaskNotFoundError({ id });
        }
        const toggled = { ...task, completed: !task.completed };
        tasks.set(id, toggled);
        return toggled;
      });

      const removeCompleted = Effect.sync(() => {
        for (const task of tasks.values()) {
          if (task.completed) {
            tasks.delete(task.id);
          }
        }
      }).pipe(Effect.withSpan("TaskRepo.removeCompleted"));

      return TaskRepo.of({ list, insert, toggle, removeCompleted });
    }),
  );
}
