import { expect } from "e2e";

import { test } from "./fixtures";

test("opens the home screen and pings the API", async ({ app, screen }) => {
  await app.open();

  await expect(screen.getByText("starts here.", { exact: false })).toBeVisible();

  // On phones the button starts under the tab bar or below the fold.
  await screen.swipe({ direction: "down" });
  const sendRequest = screen.getByRole("button", "Send a request");
  await screen.scrollUntilVisible(sendRequest);
  await sendRequest.tap();
  await expect(screen.getByText("ms round trip", { exact: false })).toBeVisible();
});
