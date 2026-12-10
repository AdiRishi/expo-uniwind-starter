import { createTRPCClient, httpBatchLink, routerType } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";

import type { AppRouter } from "@repo/api";

export const { TRPCProvider, useTRPC, useTRPCClient } = createTRPCContext<AppRouter>();

export const trpcClient = createTRPCClient({
  router: routerType<AppRouter>(),
  links: [httpBatchLink({ url: `${process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:3000"}/api/trpc` })],
});
