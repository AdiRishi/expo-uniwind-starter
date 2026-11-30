import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createTestApi } from "../../src/testing";

describe("system", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("answers a ping with the server's clock", async () => {
    vi.setSystemTime(new Date("2026-05-01T01:00:00.000Z"));

    await expect(createTestApi().client.system.ping.query()).resolves.toEqual({
      servedAt: "2026-05-01T01:00:00.000Z",
    });
  });
});
