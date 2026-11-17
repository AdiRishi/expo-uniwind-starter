import type { FetchableObject } from "nitro/h3";

import { createFetchHandler } from "@repo/api";

import { CloudflareServices } from "../../../src/layers/cloudflare";

export default {
  fetch: createFetchHandler(CloudflareServices, "/api/trpc"),
} satisfies FetchableObject;
