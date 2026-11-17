import { createTRPCClient, httpLink } from "@trpc/client";
import { Effect, Layer } from "effect";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFetchHandler, TaskNotFoundError, TaskRepo, type AppRouter } from "../../index";

const createClient = (layer: Layer.Layer<TaskRepo> = TaskRepo.layerMemory) => {
  const handler = createFetchHandler(layer, "/api/trpc");

  return createTRPCClient<AppRouter>({
    links: [
      httpLink({
        url: "http://localhost/api/trpc",
        fetch: (input, { signal, ...init } = {}) => handler(new Request(input, { ...init, signal: signal ?? null })),
      }),
    ],
  });
};

describe("tasks", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("creates an incomplete task stamped with its creation time", async () => {
    const client = createClient();
    vi.setSystemTime(new Date("2026-05-01T01:00:00.000Z"));

    const task = await client.tasks.create.mutate({ title: "Write the README" });

    expect(task).toEqual({
      id: expect.any(String),
      title: "Write the README",
      completed: false,
      createdAt: "2026-05-01T01:00:00.000Z",
    });
  });

  it("lists tasks newest first", async () => {
    const client = createClient();
    vi.setSystemTime(new Date("2026-05-01T01:00:00.000Z"));
    const first = await client.tasks.create.mutate({ title: "First" });
    vi.setSystemTime(new Date("2026-05-01T01:01:00.000Z"));
    const second = await client.tasks.create.mutate({ title: "Second" });

    await expect(client.tasks.list.query()).resolves.toEqual([second, first]);
  });

  it("rejects an empty title with a message for the title field", async () => {
    const client = createClient();

    await expect(client.tasks.create.mutate({ title: "" })).rejects.toMatchObject({
      data: { code: "BAD_REQUEST", fieldErrors: { title: ["Title is required"] } },
    });
    await expect(client.tasks.list.query()).resolves.toEqual([]);
  });

  it("toggles a task between complete and incomplete", async () => {
    const client = createClient();
    const task = await client.tasks.create.mutate({ title: "Ship it" });

    await expect(client.tasks.toggle.mutate({ id: task.id })).resolves.toEqual({
      ...task,
      completed: true,
    });
    await expect(client.tasks.toggle.mutate({ id: task.id })).resolves.toEqual(task);
  });

  it("deletes a task", async () => {
    const client = createClient();
    const kept = await client.tasks.create.mutate({ title: "Keep" });
    const removed = await client.tasks.create.mutate({ title: "Remove" });

    await expect(client.tasks.delete.mutate({ id: removed.id })).resolves.toEqual({
      id: removed.id,
    });
    await expect(client.tasks.list.query()).resolves.toEqual([kept]);
  });

  it("reports a missing task as NOT_FOUND", async () => {
    const client = createClient();
    const notFound = { message: "Task not found", data: { code: "NOT_FOUND" } };

    await expect(client.tasks.toggle.mutate({ id: "missing" })).rejects.toMatchObject(notFound);
    await expect(client.tasks.delete.mutate({ id: "missing" })).rejects.toMatchObject(notFound);
  });

  it("sends no stack trace to clients", async () => {
    const client = createClient();

    const error = await client.tasks.toggle.mutate({ id: "missing" }).catch((caught: unknown) => caught);

    expect(error).toMatchObject({ data: { code: "NOT_FOUND" } });
    expect(error).not.toHaveProperty("data.stack");
  });

  it("reports a failing repository as INTERNAL_SERVER_ERROR without its message", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const defect = Effect.die(new Error("D1_ERROR: no such table: tasks"));
    const brokenRepo = Layer.succeed(TaskRepo)({
      list: defect,
      insert: () => defect,
      toggle: () => defect,
      remove: () => defect,
    });
    const client = createClient(brokenRepo);

    await expect(client.tasks.list.query()).rejects.toMatchObject({
      message: "Internal server error",
      data: { code: "INTERNAL_SERVER_ERROR" },
    });
  });

  it("interrupts the work of a request the client cancels", async () => {
    const started = Promise.withResolvers<void>();
    const interrupted = Promise.withResolvers<void>();
    const hangingList = Effect.sync(() => started.resolve()).pipe(
      Effect.andThen(Effect.never),
      Effect.onInterrupt(() => Effect.sync(() => interrupted.resolve())),
    );
    const hangingRepo = Layer.succeed(TaskRepo)({
      list: hangingList,
      insert: () => Effect.void,
      toggle: (id) => Effect.fail(new TaskNotFoundError({ id })),
      remove: (id) => Effect.fail(new TaskNotFoundError({ id })),
    });
    const client = createClient(hangingRepo);
    const controller = new AbortController();

    const request = client.tasks.list.query(undefined, { signal: controller.signal });
    await started.promise;
    controller.abort();

    await expect(request).rejects.toMatchObject({ data: { code: "CLIENT_CLOSED_REQUEST" } });
    await expect(interrupted.promise).resolves.toBeUndefined();
  });
});
