import { screen, userEvent } from "@testing-library/react-native";

import { renderApp } from "../helpers/render-app";

test("an unknown link explains itself and leads back home", async () => {
  const user = userEvent.setup();
  await renderApp({ initialUrl: "/no-such-screen" });

  expect(await screen.findByText("Page not found")).toBeOnTheScreen();
  await user.press(screen.getByRole("button", { name: "Go home" }));

  expect(await screen.findByText("Your app starts here.")).toBeOnTheScreen();
});
