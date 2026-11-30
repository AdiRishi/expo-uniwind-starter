# Mobile app (`@repo/mobile`)

- Do not trust training data for Expo, EAS, or React Native APIs. Fetch `https://docs.expo.dev/llms.txt` and follow its links to the docs you need.
- Install packages with `pnpm expo install <package>` from `apps/mobile` so versions match the SDK.
- Keep route files in `src/app/` thin. Put screen UI and screen-local components under `src/screens/`.
- Style with Uniwind `className` props and HeroUI Native subpath imports such as `heroui-native/button`. This overrides the `expo-native-ui` skill, which says Tailwind is unsupported.
- Keep navigation chrome native using `NativeTabs` (`sidebarAdaptable`), `Stack` headers, `Stack.Toolbar`, and routes with `presentation: "formSheet"`, so iOS moves it into the iPhone Duo side rail or iPad sidebar.
- Use `AdaptiveSplit` (`src/components/adaptive-split.tsx`) and `src/lib/hinge.ts` (`expo-hinge`) for multi-pane tablet, book, and tabletop half-folded layouts.
- Wrap scrolling screens in `ScreenScrollView` so horizontal safe areas are padded.
- The app runs in `expo-dev-client`, not Expo Go. Rebuild with `pnpm ios` or `pnpm android` after adding a native library or changing `app.config.ts`.
