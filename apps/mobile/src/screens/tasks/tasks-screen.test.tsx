import { screen, userEvent } from "@testing-library/react-native";

import { renderApp } from "@/test/render-app";

async function addTask(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.press(await screen.findByRole("button", { name: "New task" }));
  await user.type(await screen.findByPlaceholderText("What needs to be done?"), title);
  await user.press(screen.getByRole("button", { name: "Add task" }));
  await screen.findByRole("checkbox", { name: title });
}

describe("Tasks", () => {
  test("adds a task from the sheet once the title is filled in", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/tasks" });

    expect(await screen.findByText("No tasks yet.")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "New task" }));
    await user.press(await screen.findByRole("button", { name: "Add task" }));
    expect(await screen.findByText("Title is required")).toBeOnTheScreen();

    await user.type(screen.getByPlaceholderText("What needs to be done?"), "Write the README");
    expect(screen.queryByText("Title is required")).not.toBeOnTheScreen();
    await user.press(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByRole("checkbox", { name: "Write the README" })).not.toBeChecked();
    expect(screen.queryByPlaceholderText("What needs to be done?")).not.toBeOnTheScreen();
  });

  test("completes a task, then deletes it", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/tasks" });
    await addTask(user, "Ship it");

    await user.press(screen.getByRole("checkbox", { name: "Ship it" }));
    await expect(screen.findByRole("checkbox", { name: "Ship it", checked: true })).resolves.toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "Delete Ship it" }));
    expect(await screen.findByText("No tasks yet.")).toBeOnTheScreen();
  });

  test("says the server is unreachable instead of showing the raw error", async () => {
    const user = userEvent.setup();
    await renderApp({ initialUrl: "/tasks", serverUnreachable: true });

    expect(await screen.findByText("Couldn't load tasks. Check that the API server is running.")).toBeOnTheScreen();

    await user.press(screen.getByRole("button", { name: "New task" }));
    await user.type(await screen.findByPlaceholderText("What needs to be done?"), "Offline task");
    await user.press(screen.getByRole("button", { name: "Add task" }));

    expect(await screen.findByText("Couldn't add the task. Check that the API server is running.")).toBeOnTheScreen();
    expect(screen.queryByText(/Network request failed/)).not.toBeOnTheScreen();
  });
});
