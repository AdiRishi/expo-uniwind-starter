declare global {
  namespace Cloudflare {
    interface GlobalProps {
      // The built Nitro Worker in `.output/server/index.mjs`, which has no types.
      mainModule: { default: ExportedHandler<Env> };
    }
  }
}

export {};
