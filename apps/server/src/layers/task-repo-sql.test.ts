import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { TaskNotFoundError, TaskRepo } from "@repo/api";

import { CloudflareServices } from "./cloudflare";

const task = (id: string, createdAt: string) => ({
  id,
  title: `Task ${id}`,
  completed: false,
  createdAt,
});

describe("TaskRepoSql on D1", () => {
  it.effect("lists tasks newest first", () =>
    Effect.gen(function* () {
      const repo = yield* TaskRepo;
      const middle = task("middle", "2026-05-01T01:00:00.000Z");
      const newest = task("newest", "2026-05-01T02:00:00.000Z");
      const oldest = task("oldest", "2026-04-30T23:00:00.000Z");
      yield* repo.insert(middle);
      yield* repo.insert(newest);
      yield* repo.insert(oldest);

      expect(yield* repo.list).toEqual([newest, middle, oldest]);
    }).pipe(Effect.provide(CloudflareServices)),
  );

  it.effect("toggles a stored task and keeps the new state", () =>
    Effect.gen(function* () {
      const repo = yield* TaskRepo;
      const stored = task("a", "2026-05-01T01:00:00.000Z");
      yield* repo.insert(stored);

      expect(yield* repo.toggle("a")).toEqual({ ...stored, completed: true });
      expect(yield* repo.list).toEqual([{ ...stored, completed: true }]);
      expect(yield* repo.toggle("a")).toEqual(stored);
    }).pipe(Effect.provide(CloudflareServices)),
  );

  it.effect("removes only the given task", () =>
    Effect.gen(function* () {
      const repo = yield* TaskRepo;
      const kept = task("kept", "2026-05-01T01:00:00.000Z");
      yield* repo.insert(kept);
      yield* repo.insert(task("removed", "2026-05-01T02:00:00.000Z"));

      yield* repo.remove("removed");

      expect(yield* repo.list).toEqual([kept]);
    }).pipe(Effect.provide(CloudflareServices)),
  );

  it.effect("fails with TaskNotFoundError for a missing task", () =>
    Effect.gen(function* () {
      const repo = yield* TaskRepo;

      expect(yield* Effect.flip(repo.toggle("missing"))).toEqual(new TaskNotFoundError({ id: "missing" }));
      expect(yield* Effect.flip(repo.remove("missing"))).toEqual(new TaskNotFoundError({ id: "missing" }));
    }).pipe(Effect.provide(CloudflareServices)),
  );
});
