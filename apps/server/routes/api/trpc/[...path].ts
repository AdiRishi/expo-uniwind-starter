import type { FetchableObject } from "nitro/h3";

import { createFetchHandler, layerMemory } from "@repo/api";

// `layerMemory` keeps data in the server's memory. Pass a layer backed by a
// database here before you deploy.
export default {
  fetch: createFetchHandler(layerMemory, "/api/trpc"),
} satisfies FetchableObject;
