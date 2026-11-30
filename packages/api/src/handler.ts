import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import type { Layer } from "effect";

import { appRouter } from "./router";
import type { ApiServices } from "./services";
import { createContext } from "./trpc";

/**
 * Serves the API at `endpoint` with the services from `layer`. Call it once at
 * module scope: every request shares the runtime built from the layer.
 */
export const createFetchHandler = <E>(
  layer: Layer.Layer<ApiServices, E>,
  endpoint: string,
): ((request: Request) => Promise<Response>) => {
  const context = createContext(layer);

  return (request) =>
    fetchRequestHandler({
      endpoint,
      req: request,
      router: appRouter,
      createContext: () => context,
      onError: ({ error }) => {
        if (error.code === "INTERNAL_SERVER_ERROR") {
          console.error(error.cause ?? error);
        }
      },
    });
};
