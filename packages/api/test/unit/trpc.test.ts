import { createTRPCClient, httpLink, routerType } from "@trpc/client";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { Effect } from "effect";
import { describe, expect, it } from "vitest";
import { z } from "zod";

import { layerMemory } from "../../src/services";
import { createContext, publicProcedure, router, type ProcedureOverride } from "../../src/trpc";

const fixtureRouter = (hanging: Effect.Effect<never>) =>
  router({
    rename: publicProcedure
      .input(z.object({ name: z.string().min(1, "Name is required") }))
      .mutation(({ ctx, input }) => ctx.run(Effect.succeed(input.name))),
    defect: publicProcedure.query(({ ctx }) => ctx.run(Effect.die(new Error("SQLITE_ERROR: no such table: users")))),
    thrown: publicProcedure.query(() => {
      throw new Error("connect ECONNREFUSED 10.0.0.5:5432");
    }),
    hang: publicProcedure.query(({ ctx }) => ctx.run(hanging)),
  });

const createClient = (hanging: Effect.Effect<never> = Effect.never, override?: ProcedureOverride) => {
  const fixture = fixtureRouter(hanging);
  const context = createContext(layerMemory, override);

  return createTRPCClient({
    router: routerType<typeof fixture>(),
    links: [
      httpLink({
        url: "http://localhost/api/trpc",
        fetch: (input, { signal, ...init } = {}) =>
          fetchRequestHandler({
            endpoint: "/api/trpc",
            req: new Request(input, { ...init, signal: signal ?? null }),
            router: fixture,
            createContext: () => context,
          }),
      }),
    ],
  });
};

describe("procedures", () => {
  it("reports invalid input with a list of messages per field", async () => {
    await expect(createClient().rename.mutate({ name: "" })).rejects.toMatchObject({
      data: { code: "BAD_REQUEST", fieldErrors: { name: ["Name is required"] } },
    });
  });

  it("reports a defect as INTERNAL_SERVER_ERROR without its message", async () => {
    await expect(createClient().defect.query()).rejects.toMatchObject({
      message: "Internal server error",
      data: { code: "INTERNAL_SERVER_ERROR" },
    });
  });

  it("reports an error thrown outside an Effect without its message", async () => {
    await expect(createClient().thrown.query()).rejects.toMatchObject({
      message: "Internal server error",
      data: { code: "INTERNAL_SERVER_ERROR" },
    });
  });

  it("sends no stack trace to clients", async () => {
    const error = await createClient()
      .defect.query()
      .catch((caught: unknown) => caught);

    expect(error).toMatchObject({ data: { code: "INTERNAL_SERVER_ERROR" } });
    expect(error).not.toHaveProperty("data.stack");
  });

  it("interrupts the work of a request the client cancels", async () => {
    const started = Promise.withResolvers<void>();
    const interrupted = Promise.withResolvers<void>();
    const hanging = Effect.sync(() => started.resolve()).pipe(
      Effect.andThen(Effect.never),
      Effect.onInterrupt(() => Effect.sync(() => interrupted.resolve())),
    );
    const client = createClient(hanging);
    const controller = new AbortController();

    const request = client.hang.query(undefined, { signal: controller.signal });
    await started.promise;
    controller.abort();

    await expect(request).rejects.toMatchObject({ data: { code: "CLIENT_CLOSED_REQUEST" } });
    await expect(interrupted.promise).resolves.toBeUndefined();
  });

  it("lets a context override replace a procedure response after input validation", async () => {
    const client = createClient(Effect.never, ({ path }) =>
      path === "rename" ? { handled: true, result: "Overridden" } : { handled: false },
    );

    await expect(client.rename.mutate({ name: "" })).rejects.toMatchObject({
      data: { code: "BAD_REQUEST", fieldErrors: { name: ["Name is required"] } },
    });
    await expect(client.rename.mutate({ name: "Original" })).resolves.toBe("Overridden");
  });
});
