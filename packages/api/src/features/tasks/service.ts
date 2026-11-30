import { Context, Effect, Layer } from "effect";

import type { Task, TaskPriority } from "@repo/contracts";

import { TaskNotFoundError } from "./errors";

export type TaskPatch = {
  readonly title?: string;
  readonly notes?: string;
  readonly priority?: TaskPriority;
};

// Oldest first so `list` returns the highest-signal task at the top.
export const SEED_TASKS: ReadonlyArray<Task> = [
  {
    id: "seed-remove-example",
    title: "Remove the Tasks example when you start building",
    notes: "Follow the three-step removal guide in README.md. The theme, hinge helper, and AdaptiveSplit stay behind.",
    priority: "low",
    completed: true,
    createdAt: "2026-11-28T09:00:00.000Z",
  },
  {
    id: "seed-tabletop-focus",
    title: "Try half-folded Focus mode on a foldable",
    notes:
      "Open Focus on iPhone Duo or an Android foldable in tabletop posture to keep the countdown angled above the crease and controls flat below it.",
    priority: "normal",
    completed: false,
    createdAt: "2026-11-29T10:15:00.000Z",
  },
  {
    id: "seed-rebrand-tokens",
    title: "Tune the light and dark theme in global.css",
    notes: "Adjust the oklch variables in apps/mobile/src/global.css to match your product palette.",
    priority: "normal",
    completed: false,
    createdAt: "2026-11-29T14:30:00.000Z",
  },
  {
    id: "seed-database-layer",
    title: "Swap in a database layer before deploying",
    notes:
      "Replace layerDevMemory in apps/server/routes/api/trpc/[...path].ts with an Effect layer backed by D1, Turso, or Postgres.",
    priority: "high",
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
    update(id: string, patch: TaskPatch): Effect.Effect<Task, TaskNotFoundError>;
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

        const update = Effect.fn("TaskRepo.update")(function* (id: string, patch: TaskPatch) {
          const task = tasks.get(id);
          if (task === undefined) {
            return yield* new TaskNotFoundError({ id });
          }
          const updated: Task = {
            ...task,
            ...(patch.title !== undefined ? { title: patch.title } : {}),
            ...(patch.notes !== undefined ? { notes: patch.notes } : {}),
            ...(patch.priority !== undefined ? { priority: patch.priority } : {}),
          };
          tasks.set(id, updated);
          return updated;
        });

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

        return TaskRepo.of({ list, insert, update, toggle, remove, removeCompleted });
      }),
    );
  }

  static readonly layerMemory = TaskRepo.makeLayerMemory();
  static readonly layerSeededMemory = TaskRepo.makeLayerMemory(SEED_TASKS);
}
