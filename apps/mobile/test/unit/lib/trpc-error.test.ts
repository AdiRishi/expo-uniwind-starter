import { getUntypedClient, isTRPCClientError, TRPCClientError, type TRPCClientErrorLike } from "@trpc/client";

import type { AppRouter } from "@repo/api";

import { getTrpcErrorMessage } from "@/lib/trpc-error";

import { createTestTrpcClient } from "../../helpers/render-app";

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

test("shows the server's validation messages", () => {
  const shape: NonNullable<TRPCClientErrorLike<AppRouter>["shape"]> = {
    code: -32600,
    message: '[{"code":"too_small","path":["name"],"message":"Name is required"}]',
    data: {
      code: "BAD_REQUEST",
      httpStatus: 400,
      fieldErrors: { name: ["Name is required"], email: ["Enter an email address"] },
    },
  };
  const error = TRPCClientError.from<AppRouter>({ error: shape });

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe("Name is required Enter an email address");
});

test("shows the fallback, not the transport error, when the server is unreachable", async () => {
  const client = getUntypedClient(createTestTrpcClient({ serverUnreachable: true }));
  const error = await rejectionOf(client.query("any.procedure"));

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});

test("shows the fallback for a server error that has no validation messages", async () => {
  const error = await rejectionOf(getUntypedClient(createTestTrpcClient()).query("missing.procedure"));

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});

test("shows the fallback when fieldErrors exists but contains no messages", () => {
  const shape: NonNullable<TRPCClientErrorLike<AppRouter>["shape"]> = {
    code: -32600,
    message: "Validation failed",
    data: {
      code: "BAD_REQUEST",
      httpStatus: 400,
      fieldErrors: { name: [] },
    },
  };
  const error = TRPCClientError.from<AppRouter>({ error: shape });

  expect(getTrpcErrorMessage(error, FALLBACK)).toBe(FALLBACK);
});
