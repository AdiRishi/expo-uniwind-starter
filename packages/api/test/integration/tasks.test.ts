import { createTRPCClient, httpLink } from "@trpc/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createFetchHandler, layerDevMemory, layerMemory, SEED_TASKS, type AppRouter } from "../../src/index";
import { createTestApi } from "../../src/testing";

const createClient = (layer = layerMemory) => {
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
  });

  it("creates an incomplete task with default notes and priority", async () => {
    const client = createClient();
    vi.setSystemTime(new Date("2026-05-01T01:00:00.000Z"));

    const task = await client.tasks.create.mutate({ title: "Write the README" });

    expect(task).toEqual({
      id: expect.any(String),
      title: "Write the README",
      notes: "",
      priority: "normal",
      completed: false,
      createdAt: "2026-05-01T01:00:00.000Z",
    });
  });

  it("creates a task with notes and priority", async () => {
    const client = createClient();
    vi.setSystemTime(new Date("2026-05-01T01:00:00.000Z"));

    const task = await client.tasks.create.mutate({
      title: "Ship foldable layout",
      notes: "Verify tabletop and book postures",
      priority: "high",
    });

    expect(task).toEqual({
      id: expect.any(String),
      title: "Ship foldable layout",
      notes: "Verify tabletop and book postures",
      priority: "high",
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

    await expect(client.tasks.create.mutate({ title: "   " })).rejects.toMatchObject({
      data: { code: "BAD_REQUEST", fieldErrors: { title: ["Title is required"] } },
    });
    await expect(client.tasks.list.query()).resolves.toEqual([]);
  });

  it("updates a task's title, notes, and priority", async () => {
    const client = createClient();
    const task = await client.tasks.create.mutate({ title: "Draft" });

    const updated = await client.tasks.update.mutate({
      id: task.id,
      title: "Published",
      notes: "Ready for review",
      priority: "high",
    });

    expect(updated).toEqual({
      ...task,
      title: "Published",
      notes: "Ready for review",
      priority: "high",
    });
    await expect(client.tasks.list.query()).resolves.toEqual([updated]);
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

  it("removes a single task and leaves others untouched", async () => {
    const client = createClient();
    const keep = await client.tasks.create.mutate({ title: "Keep" });
    const removeMe = await client.tasks.create.mutate({ title: "Remove" });

    await client.tasks.remove.mutate({ id: removeMe.id });

    await expect(client.tasks.list.query()).resolves.toEqual([keep]);
  });

  it("clears completed tasks and keeps the rest", async () => {
    const client = createClient();
    const kept = await client.tasks.create.mutate({ title: "Keep" });
    const done = await client.tasks.create.mutate({ title: "Done" });
    await client.tasks.toggle.mutate({ id: done.id });

    await client.tasks.clearCompleted.mutate();

    await expect(client.tasks.list.query()).resolves.toEqual([kept]);
  });

  it("keeps open tasks untouched when clearing completed tasks with none completed", async () => {
    const client = createClient();
    const open = await client.tasks.create.mutate({ title: "Still open" });

    await client.tasks.clearCompleted.mutate();

    await expect(client.tasks.list.query()).resolves.toEqual([open]);
  });

  it("reports a missing task as NOT_FOUND for toggle, update, and remove", async () => {
    const client = createClient();

    await expect(client.tasks.toggle.mutate({ id: "missing" })).rejects.toMatchObject({
      message: "Task not found",
      data: { code: "NOT_FOUND" },
    });
    await expect(client.tasks.update.mutate({ id: "missing", title: "Nope" })).rejects.toMatchObject({
      message: "Task not found",
      data: { code: "NOT_FOUND" },
    });
    await expect(client.tasks.remove.mutate({ id: "missing" })).rejects.toMatchObject({
      message: "Task not found",
      data: { code: "NOT_FOUND" },
    });
  });

  it("seeds starter tasks only on layerDevMemory", async () => {
    const devClient = createClient(layerDevMemory);
    const list = await devClient.tasks.list.query();

    expect(list).toHaveLength(SEED_TASKS.length);
    expect(list[0]?.id).toBe(SEED_TASKS.at(-1)?.id);
  });

  it("supports typed procedure overrides and failures through createTestApi", async () => {
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Real task" });

    api.respond("tasks.list", () => [
      {
        id: "stub-1",
        title: "From override",
        notes: "",
        priority: "normal",
        completed: true,
        createdAt: "2026-05-01T00:00:00.000Z",
      },
    ]);
    await expect(api.client.tasks.list.query()).resolves.toEqual([
      {
        id: "stub-1",
        title: "From override",
        notes: "",
        priority: "normal",
        completed: true,
        createdAt: "2026-05-01T00:00:00.000Z",
      },
    ]);

    api.fail("tasks.create", { code: "INTERNAL_SERVER_ERROR", message: "Secret internal error" });
    await expect(api.client.tasks.create.mutate({ title: "Blocked" })).rejects.toMatchObject({
      message: "Internal server error",
      data: { code: "INTERNAL_SERVER_ERROR" },
    });

    api.clearOverrides();
    const restored = await api.client.tasks.list.query();
    expect(restored.map((task) => task.title)).toEqual(["Real task"]);

    api.reset();
    await expect(api.client.tasks.list.query()).resolves.toEqual([]);
  });
});
