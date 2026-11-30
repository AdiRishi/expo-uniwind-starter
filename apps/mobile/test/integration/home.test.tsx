import { screen, userEvent } from "@testing-library/react-native";

import { renderApp } from "../helpers/render-app";

describe("Home", () => {
  test("renders the headline and lets the user inspect each stack layer", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/" });

    expect(await screen.findByText("Your app\nstarts here.")).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Expo" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "tRPC" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Effect" })).toBeOnTheScreen();
    expect(screen.getByRole("button", { name: "Nitro" })).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Effect" }));
    expect(screen.getByText("packages/api/src/features/tasks/service.ts")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Effect" }));
    expect(screen.queryByText("packages/api/src/features/tasks/service.ts")).not.toBeOnTheScreen();
  });

  test("shows live posture and angle when running on a half-folded device", async () => {
    await renderApp({
      initialUrl: "/",
      window: { width: 669, height: 951 },
      hinge: { status: "partiallyOpen", angle: 112 },
    });

    expect(await screen.findByLabelText("Posture Tabletop at 112 degrees")).toBeOnTheScreen();
  });
});
