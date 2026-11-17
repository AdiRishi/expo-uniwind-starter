import type { TRPCClientErrorLike } from "@trpc/client";

import type { AppRouter } from "@repo/api";

/**
 * Turns a tRPC error into text a user can read.
 *
 * It shows the server's validation messages when there are any, and the
 * fallback otherwise. It never shows `error.message`, which is a JSON list of
 * Zod issues on a validation failure and "Network request failed" when the
 * server is unreachable.
 */
export function getTrpcErrorMessage(error: TRPCClientErrorLike<AppRouter>, fallback: string): string {
  const messages = Object.values(error.data?.fieldErrors ?? {}).flatMap((fieldMessages) => fieldMessages ?? []);

  return messages.length > 0 ? messages.join(" ") : fallback;
}
