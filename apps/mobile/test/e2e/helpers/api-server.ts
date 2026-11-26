import { createServer, type IncomingMessage, type ServerResponse } from "node:http";

import { createTestApi, type TestApi } from "@repo/api/testing";

export interface TestApiServer {
  readonly api: TestApi;
  readonly port: number;
  readonly url: string;
  readonly close: () => Promise<void>;
}

async function readBody(req: IncomingMessage): Promise<Uint8Array | undefined> {
  if (req.method === "GET" || req.method === "HEAD") {
    return undefined;
  }

  const chunks: Uint8Array[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
  }
  return chunks.length > 0 ? Buffer.concat(chunks) : undefined;
}

function toWebHeaders(req: IncomingMessage): Headers {
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (Array.isArray(value)) {
      for (const item of value) {
        headers.append(key, item);
      }
    } else if (value !== undefined) {
      headers.set(key, value);
    }
  }
  return headers;
}

async function writeWebResponse(res: ServerResponse, response: Response) {
  res.statusCode = response.status;
  response.headers.forEach((value, key) => {
    res.setHeader(key, value);
  });
  const body = Buffer.from(await response.arrayBuffer());
  res.end(body);
}

/**
 * Starts a local HTTP server that answers `/api/trpc` from an in-memory
 * `TestApi`, so mobile E2E tests never need `@repo/server` or a database.
 */
export async function startTestApiServer(port = Number(process.env.E2E_API_PORT ?? 3000)): Promise<TestApiServer> {
  const api = createTestApi();
  let url = `http://127.0.0.1:${port}`;

  const server = createServer((req, res) => {
    const controller = new AbortController();
    res.on("close", () => {
      if (!res.writableEnded) {
        controller.abort();
      }
    });

    void (async () => {
      try {
        const body = await readBody(req);
        const init: RequestInit = {
          method: req.method ?? "GET",
          headers: toWebHeaders(req),
          signal: controller.signal,
          ...(body !== undefined ? { body: Buffer.from(body) } : {}),
        };
        const request = new Request(`${url}${req.url ?? "/"}`, init);
        const response = await api.fetch(request);
        await writeWebResponse(res, response);
      } catch {
        // Drop the socket on simulated offline errors so the app sees a real network failure.
        if (!res.writableEnded) {
          res.destroy();
        }
      }
    })();
  });

  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", reject);
      resolve();
    });
  });

  const address = server.address();
  const boundPort = typeof address === "object" && address !== null ? address.port : port;
  url = `http://127.0.0.1:${boundPort}`;

  return {
    api,
    port: boundPort,
    url,
    close: () =>
      new Promise<void>((resolve, reject) => {
        server.close((error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        });
      }),
  };
}
