import { screen, userEvent } from "@testing-library/react-native";

import { createTestApi, pressHeaderButton, renderApp } from "../helpers/render-app";

describe("Tasks", () => {
  test("adds a task from the sheet once the title is filled in", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/tasks" });

    expect(await screen.findByText("No tasks yet")).toBeOnTheScreen();

    await pressHeaderButton("New task");
    await user.press(await screen.findByRole("button", { name: "Add task" }));
    expect(await screen.findByText("Title is required")).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText("What needs to be done?"), "Write the README");
    expect(screen.queryByText("Title is required")).not.toBeOnTheScreen();
    await user.press(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByRole("checkbox", { name: "Write the README" })).not.toBeChecked();
    expect(screen.queryByPlaceholderText("What needs to be done?")).not.toBeOnTheScreen();
  });

  test("completes a task, clears only completed tasks, and keeps open tasks", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Keep open" });
    await api.client.tasks.create.mutate({ title: "Ship it" });
    await renderApp({ initialUrl: "/tasks", api });

    await user.press(await screen.findByRole("checkbox", { name: "Ship it" }));
    await expect(screen.findByRole("checkbox", { name: "Ship it", checked: true })).resolves.toBeOnTheScreen();
    expect(screen.getByText("1 completed")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Clear" }));
    await expect(screen.findByRole("checkbox", { name: "Keep open" })).resolves.toBeOnTheScreen();
    expect(screen.queryByRole("checkbox", { name: "Ship it" })).not.toBeOnTheScreen();
    expect(screen.queryByText("1 completed")).not.toBeOnTheScreen();
  });

  test("filters between all, open, and completed tasks", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Open item" });
    const done = await api.client.tasks.create.mutate({ title: "Done item" });
    await api.client.tasks.toggle.mutate({ id: done.id });
    await renderApp({ initialUrl: "/tasks", api });

    expect(await screen.findByRole("checkbox", { name: "Open item" })).toBeOnTheScreen();
    expect(screen.getByRole("checkbox", { name: "Done item" })).toBeOnTheScreen();

    await user.press(screen.getByRole("tab", { name: "Open" }));
    expect(screen.getByRole("checkbox", { name: "Open item" })).toBeOnTheScreen();
    expect(screen.queryByRole("checkbox", { name: "Done item" })).not.toBeOnTheScreen();

    await user.press(screen.getByRole("tab", { name: "Done" }));
    expect(screen.queryByRole("checkbox", { name: "Open item" })).not.toBeOnTheScreen();
    expect(screen.getByRole("checkbox", { name: "Done item" })).toBeOnTheScreen();
  });

  test("opens task detail on a compact phone to edit notes, change priority, and delete", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Draft release notes" });
    await renderApp({ initialUrl: "/tasks", api });

    await user.press(await screen.findByRole("button", { name: "Open Draft release notes" }));

    const notesInput = await screen.findByLabelText("Task notes");
    await user.type(notesInput, "Include iPhone Duo screenshots");
    await user.press(screen.getByRole("radio", { name: "High priority" }));
    await user.press(screen.getByRole("button", { name: "Save changes" }));

    const updated = (await api.client.tasks.list.query())[0];
    expect(updated?.notes).toBe("Include iPhone Duo screenshots");
    expect(updated?.priority).toBe("high");

    await user.press(screen.getByRole("button", { name: "Delete task" }));
    expect(await screen.findByText("No tasks yet")).toBeOnTheScreen();
  });

  test("renders the task list and selected detail side by side on wide screens", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "First task", notes: "First note" });
    await api.client.tasks.create.mutate({ title: "Second task", notes: "Second note" });
    await renderApp({
      initialUrl: "/tasks",
      api,
      window: { width: 951, height: 669 },
      hinge: { status: "fullyOpen", angle: 180 },
    });

    // Newest task is selected automatically in the detail pane.
    expect(await screen.findByDisplayValue("Second note")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Open First task" }));
    expect(await screen.findByDisplayValue("First note")).toBeOnTheScreen();
  });

  test("runs focus mode in tabletop posture and marks the task complete", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    const task = await api.client.tasks.create.mutate({ title: "Review PR", notes: "Check hinge tests" });
    await renderApp({
      initialUrl: `/tasks/focus/${task.id}`,
      api,
      window: { width: 669, height: 951 },
      hinge: { status: "partiallyOpen", angle: 110 },
    });

    expect(await screen.findByText("25:00")).toBeOnTheScreen();
    expect(screen.getByText("Review PR")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "15 min" }));
    expect(screen.getByText("15:00")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Mark task complete" }));
    expect(await screen.findByRole("button", { name: "Completed" })).toBeOnTheScreen();
  });

  test("rolls back an optimistic toggle when the server rejects it", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Rollback me" });
    api.fail("tasks.toggle", "INTERNAL_SERVER_ERROR");
    await renderApp({ initialUrl: "/tasks", api });

    const checkbox = await screen.findByRole("checkbox", { name: "Rollback me" });
    expect(checkbox).not.toBeChecked();

    await user.press(checkbox);
    await expect(screen.findByRole("checkbox", { name: "Rollback me", checked: false })).resolves.toBeOnTheScreen();
    expect(screen.queryByText("1 completed")).not.toBeOnTheScreen();
  });

  test("recovers from an initial load failure when the user taps Try again", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    api.fail("tasks.list", "INTERNAL_SERVER_ERROR");
    await renderApp({ initialUrl: "/tasks", api });

    expect(await screen.findByText("Couldn't load tasks. Check that the API server is running.")).toBeOnTheScreen();

    api.clearOverrides();
    await api.client.tasks.create.mutate({ title: "Recovered task" });
    await user.press(screen.getByRole("button", { name: "Try again" }));

    expect(await screen.findByRole("checkbox", { name: "Recovered task" })).toBeOnTheScreen();
  });

  test("shows a fallback alert when creating a task fails on the server", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    api.fail("tasks.create", { code: "INTERNAL_SERVER_ERROR", message: "Database unavailable" });
    await renderApp({ initialUrl: "/tasks", api });

    expect(await screen.findByText("No tasks yet")).toBeOnTheScreen();
    await pressHeaderButton("New task");
    await user.type(await screen.findByPlaceholderText("What needs to be done?"), "Failing task");
    await user.press(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByText("Couldn't add the task. Check that the API server is running.")).toBeOnTheScreen();
    expect(screen.queryByText(/Database unavailable/)).not.toBeOnTheScreen();
  });

  test("says the server is unreachable instead of showing the raw error", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/tasks", serverUnreachable: true });

    expect(await screen.findByText("Couldn't load tasks. Check that the API server is running.")).toBeOnTheScreen();

    await pressHeaderButton("New task");
    await user.type(await screen.findByPlaceholderText("What needs to be done?"), "Offline task");
    await user.press(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByText("Couldn't add the task. Check that the API server is running.")).toBeOnTheScreen();
    expect(screen.queryByText(/Network request failed/)).not.toBeOnTheScreen();
  });
});
