import { QueryClient } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { Stack } from "expo-router";
import { fireEvent, renderRouter, screen, waitFor } from "expo-router/testing-library";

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

type HeaderButtonItem = { buttonId: string; title?: string };

/**
 * Presses a `Stack.Toolbar` button by its label. The native header draws these
 * buttons outside React, so this sends the press event the native header sends.
 */
export async function pressHeaderButton(label: string) {
  const [header, buttonId] = await waitFor(() => {
    for (const config of screen.container.queryAll((node) => node.type === "RNSScreenStackHeaderConfig")) {
      const items: HeaderButtonItem[] = [
        ...(config.props.headerLeftBarButtonItems ?? []),
        ...(config.props.headerRightBarButtonItems ?? []),
      ];
      const item = items.find((candidate) => candidate.title === label);
      if (item) {
        return [config, item.buttonId] as const;
      }
    }
    throw new Error(`No header button labelled "${label}"`);
  });

  await fireEvent(header, "pressHeaderBarButtonItem", { nativeEvent: { buttonId } });
}
