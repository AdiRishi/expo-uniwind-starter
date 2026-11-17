import { isTRPCClientError } from "@trpc/client";

import type { AppRouter } from "@repo/api";

import { createTestTrpcClient } from "@/test/render-app";

import { getTrpcErrorMessage } from "./trpc-error";

async function rejectionOf(request: Promise<unknown>) {
  const error = await request.then(
    () => undefined,
    (cause: unknown) => cause,
  );
  if (!isTRPCClientError<AppRouter>(error)) {
    throw new Error("Expected the request to fail with a tRPC client error");
  }
  return error;
}

const FALLBACK = "Something went wrong.";

test("shows the server's validation messages", async () => {
  const error = await rejectionOf(createTestTrpcClient().tasks.create.mutate({ title: "" }));

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe("Title is required");
});

test("shows the fallback, not the transport error, when the server is unreachable", async () => {
  const client = createTestTrpcClient({ serverUnreachable: true });
  const error = await rejectionOf(client.tasks.list.query());

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});

test("shows the fallback for a server error that has no validation messages", async () => {
  const error = await rejectionOf(createTestTrpcClient().tasks.toggle.mutate({ id: "missing" }));

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});
