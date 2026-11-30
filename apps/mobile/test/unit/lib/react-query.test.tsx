import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import { renderRouter, screen, testRouter } from "expo-router/testing-library";
import { Text } from "react-native";

import { useScreenQuery } from "@/lib/react-query";

test("useScreenQuery pauses refetches while its screen is blurred and refetches on return", async () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: 0 } },
  });
  let fetches = 0;

  function FirstScreen() {
    const query = useScreenQuery({
      queryKey: ["counter"],
      queryFn: () => {
        fetches += 1;
        return `load-${fetches}`;
      },
    });
    return <Text>{query.data ?? "loading"}</Text>;
  }

  function SecondScreen() {
    return <Text>Other screen</Text>;
  }

  await renderRouter(
    {
      _layout: () => (
        <QueryClientProvider client={queryClient}>
          <Stack />
        </QueryClientProvider>
      ),
      index: FirstScreen,
      other: SecondScreen,
    },
    { initialUrl: "/" },
  );

  expect(await screen.findByText("load-1")).toBeOnTheScreen();
  expect(fetches).toBe(1);

  await testRouter.push("/other");
  expect(await screen.findByText("Other screen")).toBeOnTheScreen();

  await queryClient.invalidateQueries({ queryKey: ["counter"] });
  expect(fetches).toBe(1);

  await testRouter.back();
  expect(await screen.findByText("load-2")).toBeOnTheScreen();
  expect(fetches).toBe(2);
});
