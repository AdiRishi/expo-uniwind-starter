import { describe, expect, it } from "vitest";

import { createTestApi } from "../../src/testing";

describe("createTestApi", () => {
  it("fails requests as network errors while offline and recovers on reset", async () => {
    const api = createTestApi();
    api.setOffline(true);

    await expect(api.fetch(new Request("http://localhost/api/trpc/missing.procedure"))).rejects.toThrow(
      "Network request failed",
    );

    api.reset();
    const response = await api.fetch(new Request("http://localhost/api/trpc/missing.procedure"));
    expect(response.status).toBe(404);
  });

  it("returns raw HTTP errors for failNext calls and then resumes normal handling", async () => {
    const api = createTestApi();
    api.failNext(503, 2);

    const first = await api.fetch(new Request("http://localhost/api/trpc/missing.procedure"));
    const second = await api.fetch(new Request("http://localhost/api/trpc/missing.procedure"));
    const third = await api.fetch(new Request("http://localhost/api/trpc/missing.procedure"));

    expect(first.status).toBe(503);
    expect(second.status).toBe(503);
    expect(third.status).toBe(404);
  });

  it("aborts a delayed request immediately when its signal cancels", async () => {
    const api = createTestApi();
    api.setDelay(60_000);
    const controller = new AbortController();

    const pending = api.fetch(
      new Request("http://localhost/api/trpc/missing.procedure", { signal: controller.signal }),
    );
    controller.abort(new Error("cancelled"));

    await expect(pending).rejects.toThrow("cancelled");
  });
});
