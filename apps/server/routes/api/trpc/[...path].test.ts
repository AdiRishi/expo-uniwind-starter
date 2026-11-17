import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

const call = (procedure: string, input?: unknown) =>
  exports.default.fetch(
    `http://localhost/api/trpc/${procedure}`,
    input === undefined
      ? {}
      : { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input) },
  );

describe("/api/trpc on the built Worker", () => {
  it("stores tasks in D1 and reports a missing task as NOT_FOUND", async () => {
    const created = await call("tasks.create", { title: "Ship it" });
    expect(created.status).toBe(200);
    const { result } = await created.json<{ result: { data: { id: string } } }>();

    const listed = await call("tasks.list");
    await expect(listed.json()).resolves.toMatchObject({
      result: { data: [{ id: result.data.id, title: "Ship it", completed: false }] },
    });

    const missing = await call("tasks.toggle", { id: "missing" });
    expect(missing.status).toBe(404);
    const body = await missing.json();
    expect(body).toMatchObject({ error: { message: "Task not found", data: { code: "NOT_FOUND" } } });
    expect(body).not.toHaveProperty("error.data.stack");
  });

  it("answers a CORS preflight from another origin", async () => {
    const response = await exports.default.fetch("http://localhost/api/trpc/tasks.create", {
      method: "OPTIONS",
      headers: {
        origin: "http://localhost:8081",
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(response.status).toBe(204);
    expect(response.headers.get("access-control-allow-origin")).toBe("*");
  });
});
