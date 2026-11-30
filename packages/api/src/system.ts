import { DateTime, Effect } from "effect";

import { publicProcedure, router } from "./trpc";

export const systemRouter = router({
  /** Answers with the server's clock, so a client can check that the API is reachable. */
  ping: publicProcedure.query(({ ctx }) =>
    ctx.run(DateTime.now.pipe(Effect.map((now) => ({ servedAt: DateTime.formatIso(now) })))),
  ),
});
