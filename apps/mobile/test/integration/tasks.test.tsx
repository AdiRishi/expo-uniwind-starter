import { act, fireEvent, screen, userEvent, waitFor } from "@testing-library/react-native";

import { setMockHinge } from "../helpers/mock-hinge";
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

  test("deletes a task through its accessibility action", async () => {
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Keep" });
    await api.client.tasks.create.mutate({ title: "Delete me" });
    await renderApp({ initialUrl: "/tasks", api });

    await fireEvent(await screen.findByRole("checkbox", { name: "Delete me" }), "accessibilityAction", {
      nativeEvent: { actionName: "delete" },
    });

    await waitFor(() => expect(screen.queryByRole("checkbox", { name: "Delete me" })).not.toBeOnTheScreen());
    expect(screen.getByRole("checkbox", { name: "Keep" })).toBeOnTheScreen();
    await expect(api.client.tasks.list.query()).resolves.toMatchObject([{ title: "Keep" }]);
  });

  test("adds tasks from the form beside the list on a wide window", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/tasks", window: { width: 951, height: 669 } });

    expect(await screen.findByText("No tasks yet")).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText("What needs to be done?"), "Write the README");
    await user.press(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByRole("checkbox", { name: "Write the README" })).toBeOnTheScreen();
    expect(screen.getByPlaceholderText("What needs to be done?")).toHaveDisplayValue("");
  });

  test("keeps a draft in the form when an open foldable folds into tabletop posture", async () => {
    const user = userEvent.setup();
    await renderApp({
      initialUrl: "/tasks",
      window: { width: 669, height: 951 },
      hinge: { status: "fullyOpen", angle: 180 },
    });

    await user.type(await screen.findByPlaceholderText("What needs to be done?"), "Half-written");
    await act(() => setMockHinge({ status: "partiallyOpen", angle: 110 }));

    expect(screen.getByPlaceholderText("What needs to be done?")).toHaveDisplayValue("Half-written");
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

  test("restores a toggled task when the server cannot be reached", async () => {
    const user = userEvent.setup();
    const api = createTestApi();
    await api.client.tasks.create.mutate({ title: "Stay open" });
    await renderApp({ initialUrl: "/tasks", api });

    const checkbox = await screen.findByRole("checkbox", { name: "Stay open" });
    api.setDelay(100);
    api.setOffline(true);
    await user.press(checkbox);

    await expect(screen.findByRole("checkbox", { name: "Stay open", checked: true })).resolves.toBeOnTheScreen();
    await expect(screen.findByRole("checkbox", { name: "Stay open", checked: false })).resolves.toBeOnTheScreen();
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
