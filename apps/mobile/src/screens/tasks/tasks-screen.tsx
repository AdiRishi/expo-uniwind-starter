import AddIcon from "@expo/material-symbols/add.xml";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import { Button } from "heroui-native/button";
import { Checkbox } from "heroui-native/checkbox";
import { ControlField } from "heroui-native/control-field";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

import type { Task } from "@repo/contracts";

import { ScreenScrollView } from "@/components/screen-scroll-view";
import { useScreenQuery } from "@/lib/react-query";
import { useTRPC } from "@/lib/trpc";
import { getTrpcErrorMessage } from "@/lib/trpc-error";

export function TasksScreen() {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const tasks = useScreenQuery(trpc.tasks.list.queryOptions());

  // Both mutations change the cached list before the server answers, so the
  // screen responds at once. The refetch afterwards replaces it with the
  // server's list, which also undoes the change if the mutation failed.
  const listKey = trpc.tasks.list.queryKey();
  const updateList = async (update: (list: ReadonlyArray<Task>) => ReadonlyArray<Task>) => {
    await queryClient.cancelQueries({ queryKey: listKey });
    queryClient.setQueryData(listKey, (list) => list && update(list));
  };
  const refetchTasks = () => queryClient.invalidateQueries({ queryKey: listKey });

  const toggleTask = useMutation(
    trpc.tasks.toggle.mutationOptions({
      onMutate: ({ id }) =>
        updateList((list) => list.map((task) => (task.id === id ? { ...task, completed: !task.completed } : task))),
      onSettled: refetchTasks,
    }),
  );
  const clearCompleted = useMutation(
    trpc.tasks.clearCompleted.mutationOptions({
      onMutate: () => updateList((list) => list.filter((task) => !task.completed)),
      onSettled: refetchTasks,
    }),
  );

  const toggle = (task: Task) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTask.mutate({ id: task.id });
  };

  return (
    <>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          accessibilityLabel="New task"
          icon={process.env.EXPO_OS === "ios" ? "plus" : AddIcon}
          onPress={() => router.push("/tasks/new")}
        >
          <Stack.Toolbar.Label>New task</Stack.Toolbar.Label>
        </Stack.Toolbar.Button>
      </Stack.Toolbar>

      <ScreenScrollView className="max-w-2xl">
        {/* `Stack.Toolbar` renders nothing on web. */}
        {process.env.EXPO_OS === "web" && <Button onPress={() => router.push("/tasks/new")}>New task</Button>}

        {tasks.isPending ? (
          <Spinner className="mt-16 self-center" />
        ) : tasks.isError ? (
          <View className="mt-16 items-center gap-4">
            <Typography color="muted" align="center">
              {getTrpcErrorMessage(tasks.error, "Couldn't load tasks. Check that the API server is running.")}
            </Typography>
            <Button variant="secondary" onPress={() => void tasks.refetch()}>
              Try again
            </Button>
          </View>
        ) : tasks.data.length === 0 ? (
          <View className="mt-16 items-center gap-1">
            <Typography type="h4">No tasks yet</Typography>
            <Typography color="muted">Add one to get started.</Typography>
          </View>
        ) : (
          <TaskList tasks={tasks.data} onToggle={toggle} onClearCompleted={() => clearCompleted.mutate()} />
        )}
      </ScreenScrollView>
    </>
  );
}

type TaskListProps = {
  tasks: ReadonlyArray<Task>;
  onToggle: (task: Task) => void;
  onClearCompleted: () => void;
};

/** Open tasks first, then the completed ones under a row that clears them. */
function TaskList({ tasks, onToggle, onClearCompleted }: TaskListProps) {
  const open = tasks.filter((task) => !task.completed);
  const completed = tasks.filter((task) => task.completed);

  return (
    // One keyed list, so a row that changes group moves instead of remounting.
    <View className="gap-2">
      {[
        ...open.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} />),
        completed.length > 0 && (
          <Animated.View
            key="completed"
            className="flex-row items-center justify-between pt-4 pl-4"
            entering={FadeIn}
            exiting={FadeOut}
            layout={LinearTransition}
          >
            <Typography type="body-sm" color="muted">
              {completed.length} completed
            </Typography>
            <Button variant="ghost" size="sm" onPress={onClearCompleted}>
              <Button.Label className="text-accent">Clear</Button.Label>
            </Button>
          </Animated.View>
        ),
        ...completed.map((task) => <TaskRow key={task.id} task={task} onToggle={onToggle} />),
      ]}
    </View>
  );
}

type TaskRowProps = {
  task: Task;
  onToggle: (task: Task) => void;
};

function TaskRow({ task, onToggle }: TaskRowProps) {
  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} layout={LinearTransition}>
      <ControlField
        accessibilityLabel={task.title}
        accessibilityState={{ checked: task.completed }}
        className="rounded-3xl bg-surface p-4"
        isSelected={task.completed}
        role="checkbox"
        onSelectedChange={() => onToggle(task)}
      >
        <ControlField.Indicator>
          <Checkbox accessible={false} className="rounded-full" variant="secondary" />
        </ControlField.Indicator>
        <Typography className="flex-1" color={task.completed ? "muted" : "default"}>
          {task.title}
        </Typography>
      </ControlField>
    </Animated.View>
  );
}
