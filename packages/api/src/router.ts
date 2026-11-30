import type { inferRouterInputs, inferRouterOutputs } from "@trpc/server";

import { tasksRouter } from "./features/tasks/procedures";
import { systemRouter } from "./system";
import { router } from "./trpc";

export const appRouter = router({
  system: systemRouter,
  tasks: tasksRouter,
});

export type AppRouter = typeof appRouter;
export type RouterInputs = inferRouterInputs<AppRouter>;
export type RouterOutputs = inferRouterOutputs<AppRouter>;
