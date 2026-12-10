import { createTRPCClient, httpLink, routerType, type TRPCClient } from "@trpc/client";
import {
  TRPCError,
  type AnyProcedure,
  type AnyRouter,
  type TRPCRouterRecord,
  type TRPC_ERROR_CODE_KEY,
  type inferProcedureInput,
  type inferProcedureOutput,
} from "@trpc/server";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";

import { appRouter, type AppRouter } from "./router";
import { layerMemory } from "./services";
import { createContext, type ProcedureOverrideResult } from "./trpc";

type FlattenProcedures<TRecord extends TRPCRouterRecord, Prefix extends string = ""> = {
  [K in keyof TRecord & string]: TRecord[K] extends AnyProcedure
    ? { [P in `${Prefix}${K}`]: TRecord[K] }
    : TRecord[K] extends AnyRouter
      ? FlattenProcedures<TRecord[K]["_def"]["record"], `${Prefix}${K}.`>
      : TRecord[K] extends TRPCRouterRecord
        ? FlattenProcedures<TRecord[K], `${Prefix}${K}.`>
        : never;
}[keyof TRecord & string];

type UnionToIntersection<U> = (U extends unknown ? (arg: U) => void : never) extends (arg: infer I) => void ? I : never;

type RawProcedureMap = FlattenProcedures<AppRouter["_def"]["record"]>;
type AppProcedureMap = [RawProcedureMap] extends [never] ? Record<never, never> : UnionToIntersection<RawProcedureMap>;

export type ProcedurePath = keyof AppProcedureMap;

export type ProcedureOverrideHandler<P extends ProcedurePath> = (
  input: inferProcedureInput<AppProcedureMap[P]>,
  options: { readonly signal: AbortSignal | undefined },
) => inferProcedureOutput<AppProcedureMap[P]> | Promise<inferProcedureOutput<AppProcedureMap[P]>>;

export type TestApiError = TRPC_ERROR_CODE_KEY | { readonly code: TRPC_ERROR_CODE_KEY; readonly message?: string };

export interface TestApiOptions {
  readonly endpoint?: string;
  readonly baseUrl?: string;
}

export interface TestApi {
  /** Typed tRPC client backed directly by this instance, unaffected by transport faults. */
  readonly client: TRPCClient<AppRouter>;
  /** Handle a Web Fetch `Request` with active overrides and transport fault controls. */
  readonly fetch: (request: Request) => Promise<Response>;
  /** Return a custom typed response for one procedure path until `reset()` or `clearOverrides()`. */
  readonly respond: <P extends ProcedurePath>(path: P, handler: ProcedureOverrideHandler<P>) => void;
  /** Fail one procedure path with a tRPC error until `reset()` or `clearOverrides()`. */
  readonly fail: <P extends ProcedurePath>(path: P, error: TestApiError) => void;
  /** Clear procedure overrides while keeping current in-memory state. */
  readonly clearOverrides: () => void;
  /** Whether incoming requests should fail as a transport error. */
  readonly isOffline: () => boolean;
  /** Fail every incoming request the way `fetch` does when the server is unreachable. */
  readonly setOffline: (offline: boolean) => void;
  /** Hold incoming requests for `ms` milliseconds before answering. */
  readonly setDelay: (ms: number) => void;
  /** Return a raw HTTP error status on the next `count` requests. */
  readonly failNext: (status?: number, count?: number) => void;
  /** Reset in-memory services, procedure overrides, and transport faults. */
  readonly reset: () => void;
}

type StoredOverride = (input: unknown, options: { readonly signal: AbortSignal | undefined }) => unknown;

function waitWithAbort(ms: number, signal: AbortSignal | null | undefined) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(signal.reason);
      return;
    }

    const onAbort = () => {
      clearTimeout(timer);
      reject(signal?.reason);
    };

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

/**
 * Creates a resettable in-memory API backed by `appRouter` and `layerMemory`,
 * with typed per-procedure overrides and transport fault controls for tests.
 */
export function createTestApi({ endpoint = "/api/trpc", baseUrl = "http://localhost" }: TestApiOptions = {}): TestApi {
  const overrides = new Map<string, StoredOverride>();
  let offline = false;
  let delayMs = 0;
  let nextFailures: number[] = [];

  const resolveOverride = async ({
    path,
    input,
    signal,
  }: {
    readonly path: string;
    readonly input: unknown;
    readonly signal: AbortSignal | undefined;
  }): Promise<ProcedureOverrideResult> => {
    const handler = overrides.get(path);
    if (handler === undefined) {
      return { handled: false };
    }
    return { handled: true, result: await handler(input, { signal }) };
  };

  let context = createContext(layerMemory, resolveOverride);

  const handleRequest = (request: Request) =>
    fetchRequestHandler({
      endpoint,
      req: request,
      router: appRouter,
      createContext: () => context,
    });

  const fetch = async (request: Request): Promise<Response> => {
    if (delayMs > 0) {
      await waitWithAbort(delayMs, request.signal);
    }

    if (offline) {
      throw new TypeError("Network request failed");
    }

    const failureStatus = nextFailures.shift();
    if (failureStatus !== undefined) {
      return new Response("Simulated server error", { status: failureStatus });
    }

    return handleRequest(request);
  };

  const client = createTRPCClient({
    router: routerType<AppRouter>(),
    links: [
      // `httpLink` sends immediately without a batching `setTimeout`, so seeding
      // works even when Jest fake timers (e.g. `userEvent.setup()`) are active.
      httpLink({
        url: `${baseUrl}${endpoint}`,
        fetch: (input, { signal, ...init } = {}) =>
          handleRequest(new Request(input, { ...init, signal: signal ?? null })),
      }),
    ],
  });

  return {
    client,
    fetch,
    respond: <P extends ProcedurePath>(path: P, handler: ProcedureOverrideHandler<P>) => {
      overrides.set(path, (input, options) =>
        // `publicProcedure` runs after `.input(...)`, so `input` matches `P`'s input schema.
        handler(input as inferProcedureInput<AppProcedureMap[P]>, options),
      );
    },
    fail: <P extends ProcedurePath>(path: P, error: TestApiError) => {
      const options = typeof error === "string" ? { code: error } : error;
      overrides.set(path, () => {
        throw new TRPCError(options);
      });
    },
    clearOverrides: () => {
      overrides.clear();
    },
    isOffline: () => offline,
    setOffline: (nextOffline: boolean) => {
      offline = nextOffline;
    },
    setDelay: (ms: number) => {
      delayMs = ms;
    },
    failNext: (status = 500, count = 1) => {
      for (let index = 0; index < count; index += 1) {
        nextFailures.push(status);
      }
    },
    reset: () => {
      overrides.clear();
      offline = false;
      delayMs = 0;
      nextFailures = [];
      context = createContext(layerMemory, resolveOverride);
    },
  };
}
