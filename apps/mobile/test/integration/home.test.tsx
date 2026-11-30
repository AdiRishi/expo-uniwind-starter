import { screen, userEvent } from "@testing-library/react-native";

import { renderApp } from "../helpers/render-app";

describe("Home", () => {
  test("lets the user inspect each layer of the stack", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/" });

    expect(await screen.findByText("Your app\nstarts here.")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Effect" }));
    expect(screen.getByText("packages/api/src/services.ts")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Effect" }));
    expect(screen.queryByText("packages/api/src/services.ts")).not.toBeOnTheScreen();
  });

  test("sends a request to the API and reports the round trip", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/" });

    await user.press(await screen.findByRole("button", { name: "Send a request" }));

    expect(await screen.findByText(/^\d+ ms round trip$/)).toBeOnTheScreen();
    expect(screen.getByText(/^Server time /)).toBeOnTheScreen();
  });

  test("says the API is unreachable when the request fails", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/", serverUnreachable: true });

    await user.press(await screen.findByRole("button", { name: "Send a request" }));

    expect(await screen.findByText("Couldn't reach the API. Check that the server is running.")).toBeOnTheScreen();
  });
});
