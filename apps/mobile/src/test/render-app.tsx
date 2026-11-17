import { QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { Stack } from "expo-router";
import { renderRouter } from "expo-router/testing-library";

import { createFetchHandler, TaskRepo, type AppRouter } from "@repo/api";

import { AppProviders } from "@/components/app-providers";

type TestApiOptions = {
  /** Fail every request the way `fetch` does when the device cannot reach the server. */
  serverUnreachable?: boolean;
};

/**
 * A tRPC client whose requests the real API router answers in-process, backed
 * by a fresh in-memory task repository.
 */
export function createTestTrpcClient({ serverUnreachable = false }: TestApiOptions = {}) {
  const handler = createFetchHandler(TaskRepo.layerMemory, "/api/trpc");

  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: "http://localhost/api/trpc",
        fetch: (input, { signal, ...init } = {}) =>
          serverUnreachable
            ? Promise.reject(new TypeError("Network request failed"))
            : handler(new Request(input, { ...init, signal: signal ?? null })),
      }),
    ],
  });
}

/** Renders the app's routes at `initialUrl` against a test API. */
export function renderApp({ initialUrl, ...apiOptions }: TestApiOptions & { initialUrl: string }) {
  const trpcClient = createTestTrpcClient(apiOptions);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  function RootLayout() {
    return (
      <AppProviders queryClient={queryClient} trpcClient={trpcClient}>
        <Stack screenOptions={{ headerShown: false }} />
      </AppProviders>
    );
  }

  return renderRouter({ appDir: "src/app", overrides: { _layout: RootLayout } }, { initialUrl });
}
