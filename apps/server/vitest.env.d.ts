import type { D1Migration } from "cloudflare:test";

declare global {
  namespace Cloudflare {
    interface Env {
      readonly TEST_MIGRATIONS: Array<D1Migration>;
    }

    interface GlobalProps {
      // The built Nitro Worker in `.output/server/index.mjs`, which has no types.
      mainModule: { default: ExportedHandler<Env> };
    }
  }
}

export {};
