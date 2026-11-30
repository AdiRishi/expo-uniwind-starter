import { Context, Effect, Layer } from "effect";

import type { Task } from "@repo/contracts";

import { TaskNotFoundError } from "./errors";

// Oldest first, because `list` returns the newest task first.
export const SEED_TASKS: ReadonlyArray<Task> = [
  {
    id: "seed-water-plants",
    title: "Water the plants",
    completed: true,
    createdAt: "2026-11-28T09:00:00.000Z",
  },
  {
    id: "seed-book-flights",
    title: "Book flights for the offsite",
    completed: false,
    createdAt: "2026-11-29T10:15:00.000Z",
  },
  {
    id: "seed-sketch-onboarding",
    title: "Sketch the onboarding flow",
    completed: false,
    createdAt: "2026-11-30T08:00:00.000Z",
  },
];

export class TaskRepo extends Context.Service<
  TaskRepo,
  {
    /** Every task, newest first. */
    readonly list: Effect.Effect<ReadonlyArray<Task>>;
    insert(task: Task): Effect.Effect<void>;
    toggle(id: string): Effect.Effect<Task, TaskNotFoundError>;
    remove(id: string): Effect.Effect<void, TaskNotFoundError>;
    readonly removeCompleted: Effect.Effect<void>;
  }
>()("@repo/api/features/tasks/TaskRepo") {
  static makeLayerMemory(initialTasks: ReadonlyArray<Task> = []) {
    return Layer.effect(
      TaskRepo,
      Effect.sync(() => {
        const tasks = new Map<string, Task>(initialTasks.map((task) => [task.id, task]));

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

        const remove = Effect.fn("TaskRepo.remove")(function* (id: string) {
          if (!tasks.delete(id)) {
            return yield* new TaskNotFoundError({ id });
          }
        });

        const removeCompleted = Effect.sync(() => {
          for (const task of tasks.values()) {
            if (task.completed) {
              tasks.delete(task.id);
            }
          }
        }).pipe(Effect.withSpan("TaskRepo.removeCompleted"));

        return TaskRepo.of({ list, insert, toggle, remove, removeCompleted });
      }),
    );
  }

  static readonly layerMemory = TaskRepo.makeLayerMemory();
  static readonly layerSeededMemory = TaskRepo.makeLayerMemory(SEED_TASKS);
}
