import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

describe("/api/trpc on the built Worker", () => {
  it("answers an unknown procedure with a tRPC NOT_FOUND error", async () => {
    const response = await exports.default.fetch("http://localhost/api/trpc/missing.procedure");

    expect(response.status).toBe(404);
    const body = await response.json();
    expect(body).toMatchObject({ error: { data: { code: "NOT_FOUND", path: "missing.procedure" } } });
    expect(body).not.toHaveProperty("error.data.stack");
  });

  it("answers a CORS preflight from another origin", async () => {
    const response = await exports.default.fetch("http://localhost/api/trpc/missing.procedure", {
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
