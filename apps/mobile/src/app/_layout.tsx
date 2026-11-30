import { Stack, type ErrorBoundaryProps } from "expo-router";

import { AppProviders } from "@/components/app-providers";
import { queryClient } from "@/lib/react-query";
import { trpcClient } from "@/lib/trpc";
import { ErrorScreen } from "@/screens/error/error-screen";
import "@/global.css";

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <AppProviders queryClient={queryClient} trpcClient={trpcClient}>
      <ErrorScreen
        title="Something went wrong"
        message="The app hit an unexpected problem. Try again, and restart the app if it keeps happening."
        actionLabel="Try again"
        onAction={() => void retry()}
      />
    </AppProviders>
  );
}

export default function RootLayout() {
  return (
    <AppProviders queryClient={queryClient} trpcClient={trpcClient}>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
