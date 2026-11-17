import { initTRPC, TRPCError, type TRPC_ERROR_CODE_KEY } from "@trpc/server";
import { Cause, Effect, Exit, Layer, ManagedRuntime, Option } from "effect";
import { flattenError, ZodError } from "zod";

import type { ApiServices } from "./services";

const errorResponses = {
  TaskNotFoundError: { code: "NOT_FOUND", message: "Task not found" },
} satisfies Record<string, { readonly code: TRPC_ERROR_CODE_KEY; readonly message: string }>;

/** An error a procedure may fail with: a tagged error that `errorResponses` maps. */
type ApiError = { readonly _tag: keyof typeof errorResponses };

interface RequestContext {
  readonly runtime: ManagedRuntime.ManagedRuntime<ApiServices, never>;
}

export const createContext = <E>(layer: Layer.Layer<ApiServices, E>): RequestContext => ({
  runtime: ManagedRuntime.make(Layer.orDie(layer)),
});

const t = initTRPC.context<RequestContext>().create({
  // tRPC adds stack traces to error responses unless `NODE_ENV` is
  // "production", which Workers do not set.
  isDev: false,
  // A Zod failure's `message` is a JSON string of issues. `fieldErrors` gives
  // forms one list of messages per field instead.
  errorFormatter: ({ shape, error }) => {
    // The cause is a `ZodError<unknown>`, so its field errors infer as `{}`.
    // The annotation is the type clients see.
    const fieldErrors: Partial<Record<string, string[]>> | null =
      error.cause instanceof ZodError ? flattenError(error.cause).fieldErrors : null;

    // tRPC copies the message of anything thrown outside `ctx.run` into the
    // response.
    const message = shape.data.code === "INTERNAL_SERVER_ERROR" ? "Internal server error" : shape.message;

    return { ...shape, message, data: { ...shape.data, fieldErrors } };
  },
});

export const router = t.router;

/**
 * Gives a procedure `ctx.run`, which runs an Effect on the shared runtime in a
 * span named after the procedure. A client that disconnects interrupts it.
 */
export const publicProcedure = t.procedure.use(({ ctx, path, signal, next }) =>
  next({
    ctx: {
      run: async <A>(effect: Effect.Effect<A, ApiError, ApiServices>): Promise<A> => {
        const exit = await ctx.runtime.runPromiseExit(effect.pipe(Effect.withSpan(`trpc.${path}`)), { signal });
        if (Exit.isSuccess(exit)) {
          return exit.value;
        }

        const error = Cause.findErrorOption(exit.cause);
        if (Option.isSome(error)) {
          throw new TRPCError(errorResponses[error.value._tag]);
        }

        if (Cause.hasInterruptsOnly(exit.cause)) {
          throw new TRPCError({ code: "CLIENT_CLOSED_REQUEST", message: "Request cancelled" });
        }

        throw new TRPCError({
          code: "INTERNAL_SERVER_ERROR",
          message: "Internal server error",
          cause: Cause.squash(exit.cause),
        });
      },
    },
  }),
);
