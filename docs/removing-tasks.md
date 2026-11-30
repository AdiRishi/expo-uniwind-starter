# Remove the Tasks example

Tasks is an example feature built across all four packages. The repo passes `pnpm check`, `pnpm test`, and `pnpm build` with no feature.

1. Delete the `tasks` files and folders in `packages/contracts`, `packages/api`, and `apps/mobile`, including their tests.
2. Run `pnpm check` and remove the remaining imports and mounts in `packages/contracts/src/index.ts`, `packages/api/src/`, and `apps/mobile/src/app/(tabs)/_layout.tsx`. Until you add your first feature, leave `export {};` in `packages/contracts/src/index.ts`, and leave `Layer.empty` for `layerMemory` and `layerDevMemory` in `packages/api/src/services.ts`.
3. Run `pnpm fix`, `pnpm check`, `pnpm test`, and `pnpm build`.

## What only Tasks uses

Remove these if your app does not need forms, header buttons, or swipeable rows:

- `@tanstack/react-form`, `@expo/ui`, and `@expo/material-symbols`
- `pressHeaderButton` in `apps/mobile/test/helpers/render-app.tsx`
- the `ReanimatedSwipeable` mock in `apps/mobile/jest.setup.ts`

## What stays

These stay for your own screens:

- `AdaptiveSplit`, `src/lib/hinge.ts`, and `expo-hinge`
- the theme tokens in `src/global.css`
- the `system.ping` procedure that Home calls

Replace the placeholder Home screen in `apps/mobile/src/screens/home/` when you build your own.
