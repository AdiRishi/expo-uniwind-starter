import { useRouter } from "expo-router";

import { ErrorScreen } from "@/screens/error/error-screen";

export default function NotFoundRoute() {
  const router = useRouter();

  return (
    <ErrorScreen
      title="Page not found"
      message="This link doesn't match any screen in the app."
      actionLabel="Go home"
      onAction={() => router.replace("/")}
    />
  );
}
