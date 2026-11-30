import { expect } from "e2e";

import { test } from "./fixtures";

test("validates and adds a task from the new-task sheet", async ({ app, screen }) => {
  await app.open();
  await screen.getByText("Tasks").tap();

  await expect(screen.getByText("No tasks yet")).toBeVisible();

  await screen.getByLabel("New task").last().tap();
  const titleInput = screen.getByLabel("Title");
  await expect(titleInput).toBeFocused();

  await titleInput.press("Enter");
  await expect(screen.getByText("Title is required")).toBeVisible();

  await titleInput.fill("Write the README");
  await expect(titleInput).toHaveValue("Write the README");
  await titleInput.press("Enter");

  await expect(screen.getByLabel("Write the README").last()).toBeVisible();
});

test("completes and clears a seeded task while keeping open tasks", async ({ app, screen, api }) => {
  await api.client.tasks.create.mutate({ title: "Keep open" });
  await api.client.tasks.create.mutate({ title: "Ship it" });

  await app.open();
  await screen.getByText("Tasks").tap();

  await screen.getByLabel("Ship it").last().tap();
  await expect(screen.getByText("1 completed")).toBeVisible();

  await screen.getByRole("button", "Clear").tap();
  await expect(screen.getByLabel("Keep open").last()).toBeVisible();
  await expect(screen.getByLabel("Ship it")).toBeHidden();
});

test("recovers from an initial load error when the user taps Try again", async ({ app, screen, api }) => {
  api.fail("tasks.list", "INTERNAL_SERVER_ERROR");

  await app.open();
  await screen.getByText("Tasks").tap();

  await expect(screen.getByText("Couldn't load tasks. Check that the API server is running.")).toBeVisible();

  api.clearOverrides();
  await api.client.tasks.create.mutate({ title: "Recovered task" });
  await screen.getByRole("button", "Try again").tap();

  await expect(screen.getByLabel("Recovered task").last()).toBeVisible();
});

test("shows a fallback alert when creating a task fails", async ({ app, screen, api }) => {
  api.fail("tasks.create", { code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });

  await app.open();
  await screen.getByText("Tasks").tap();

  await screen.getByLabel("New task").last().tap();
  const titleInput = screen.getByLabel("Title");
  await expect(titleInput).toBeFocused();

  await titleInput.fill("Failing task");
  await expect(titleInput).toHaveValue("Failing task");
  await titleInput.press("Enter");

  await expect(screen.getByText("Couldn't add the task. Check that the API server is running.")).toBeVisible();
  await expect(screen.getByText("Database unavailable", { exact: false })).toBeHidden();
});
