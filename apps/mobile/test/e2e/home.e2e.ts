import { expect } from "e2e";

import { test } from "./fixtures";

test("opens the home screen", async ({ app, screen }) => {
  await app.open();

  await expect(screen.getByText("starts here.", { exact: false })).toBeVisible();
  await expect(screen.getByText("Expo on top.", { exact: false })).toBeVisible();
});
