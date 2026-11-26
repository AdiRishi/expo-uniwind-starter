import { screen } from "@testing-library/react-native";

import { renderApp } from "../helpers/render-app";

test("renders the home screen and its layer tiles", async () => {
  await renderApp({ initialUrl: "/" });

  expect(await screen.findByText("Your app\nstarts here.")).toBeOnTheScreen();
  expect(screen.getByText("tRPC")).toBeOnTheScreen();
  expect(screen.getByText("Effect")).toBeOnTheScreen();
  expect(screen.getByText("Nitro")).toBeOnTheScreen();
});
