import type { FetchableObject } from "nitro/h3";

import { createFetchHandler, layerDevMemory } from "@repo/api";

// `layerDevMemory` keeps starter data in the server's memory. Pass a layer
// backed by a database here before you deploy.
export default {
  fetch: createFetchHandler(layerDevMemory, "/api/trpc"),
} satisfies FetchableObject;
