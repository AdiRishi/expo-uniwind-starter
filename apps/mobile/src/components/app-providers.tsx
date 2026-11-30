import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import type { TRPCClient } from "@trpc/client";
import { DarkTheme, DefaultTheme, ThemeProvider, type Theme } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useThemeColor } from "heroui-native/hooks";
import { HeroUINativeProvider } from "heroui-native/provider";
import type { ReactNode } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { useUniwind } from "uniwind";

import type { AppRouter } from "@repo/api";

import { TRPCProvider } from "@/lib/trpc";

type AppProvidersProps = {
  queryClient: QueryClient;
  trpcClient: TRPCClient<AppRouter>;
  children: ReactNode;
};

export function AppProviders({ queryClient, trpcClient, children }: AppProvidersProps) {
  const navigationTheme = useNavigationTheme();

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider config={{ devInfo: { stylingPrinciples: false } }}>
        <QueryClientProvider client={queryClient}>
          <TRPCProvider queryClient={queryClient} trpcClient={trpcClient}>
            <ThemeProvider value={navigationTheme}>
              {children}
              <StatusBar style="auto" />
            </ThemeProvider>
          </TRPCProvider>
        </QueryClientProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}

// Native navigators draw their own backgrounds and headers from this theme.
// Building it from the HeroUI tokens keeps them the same color as the content.
function useNavigationTheme(): Theme {
  const { theme } = useUniwind();
  const [background, foreground, border, accent, danger] = useThemeColor([
    "background",
    "foreground",
    "border",
    "accent",
    "danger",
  ]);
  const base = theme === "dark" ? DarkTheme : DefaultTheme;

  return {
    ...base,
    colors: { primary: accent, background, card: background, text: foreground, border, notification: danger },
  };
}
