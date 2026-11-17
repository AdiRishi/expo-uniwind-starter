import { initTRPC, TRPCError, type TRPC_ERROR_CODE_KEY } from "@trpc/server";
import { Cause, Effect, Exit, Layer, ManagedRuntime, Option } from "effect";
import { flattenError, ZodError } from "zod";

import type { TaskNotFoundError } from "./features/tasks/errors";
import type { TaskRepo } from "./features/tasks/service";

/** The services a host's layer must provide. */
export type ApiServices = TaskRepo;

type ApiError = TaskNotFoundError;

const errorResponses: {
  readonly [Tag in ApiError["_tag"]]: { readonly code: TRPC_ERROR_CODE_KEY; readonly message: string };
} = {
  TaskNotFoundError: { code: "NOT_FOUND", message: "Task not found" },
};

export interface Context {
  readonly run: <A>(effect: Effect.Effect<A, ApiError, ApiServices>) => Promise<A>;
}

export const createContext = <E>(layer: Layer.Layer<ApiServices, E>): Context => {
  const runtime = ManagedRuntime.make(Layer.orDie(layer));

  return {
    run: async (effect) => {
      const exit = await runtime.runPromiseExit(effect);
      if (Exit.isSuccess(exit)) {
        return exit.value;
      }

      const error = Cause.findErrorOption(exit.cause);
      if (Option.isSome(error)) {
        throw new TRPCError(errorResponses[error.value._tag]);
      }

      throw new TRPCError({
        code: "INTERNAL_SERVER_ERROR",
        message: "Internal server error",
        cause: Cause.squash(exit.cause),
      });
    },
  };
};

const t = initTRPC.context<Context>().create({
  // A Zod failure's `message` is a JSON string of issues. `fieldErrors` gives
  // forms one list of messages per field instead.
  errorFormatter: ({ shape, error }) => ({
    ...shape,
    data: {
      ...shape.data,
      fieldErrors: error.cause instanceof ZodError ? flattenError(error.cause).fieldErrors : null,
    },
  }),
});

export const router = t.router;
export const publicProcedure = t.procedure;
