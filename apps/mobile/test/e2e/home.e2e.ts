import { expect } from "e2e";

import { test } from "./fixtures";

test("opens the home screen and pings the API", async ({ app, screen }) => {
  await app.open();

  await expect(screen.getByText("starts here.", { exact: false })).toBeVisible();

  await screen.getByRole("button", "Send a request").tap();
  await expect(screen.getByText("ms round trip", { exact: false })).toBeVisible();
});
