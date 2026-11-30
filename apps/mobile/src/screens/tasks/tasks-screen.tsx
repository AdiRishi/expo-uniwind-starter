import AddIcon from "@expo/material-symbols/add.xml";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Button } from "heroui-native/button";
import { Checkbox } from "heroui-native/checkbox";
import { ControlField } from "heroui-native/control-field";
import { Spinner } from "heroui-native/spinner";
import { Surface } from "heroui-native/surface";
import { Typography } from "heroui-native/text";
import type { ReactElement } from "react";
import { Pressable, View } from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import type { Task } from "@repo/contracts";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { useScreenPaddingClassName } from "@/components/screen-padding";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { StatusMessage } from "@/components/status-message";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useScreenQuery } from "@/lib/react-query";
import { useTRPC } from "@/lib/trpc";
import { getTrpcErrorMessage } from "@/lib/trpc-error";

import { NewTaskForm } from "./new-task-form";
import { useTaskMutations } from "./use-task-mutations";

export function TasksScreen() {
  const trpc = useTRPC();
  const router = useRouter();
  const tasks = useScreenQuery(trpc.tasks.list.queryOptions());
  const { toggleTask, removeTask, clearCompleted } = useTaskMutations();
  // Phones open the form in a sheet. Wider windows show it beside the list.
  const isStacked = useAdaptiveLayout() === "stacked";

  const toggle = (task: Task) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTask.mutate({ id: task.id });
  };

  const remove = (task: Task) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    removeTask.mutate({ id: task.id });
  };

  const emptyState = tasks.isPending ? (
    <Spinner className="self-center" />
  ) : tasks.isError ? (
    <StatusMessage
      message={getTrpcErrorMessage(tasks.error, "Couldn't load tasks. Check that the API server is running.")}
    >
      <Button variant="secondary" onPress={() => void tasks.refetch()}>
        Try again
      </Button>
    </StatusMessage>
  ) : (
    <StatusMessage message={isStacked ? "Add one to get started." : "Add one with the form."} title="No tasks yet" />
  );

  return (
    <>
      {isStacked && (
        <Stack.Toolbar placement="right">
          <Stack.Toolbar.Button
            accessibilityLabel="New task"
            icon={process.env.EXPO_OS === "ios" ? "plus" : AddIcon}
            onPress={() => router.push("/tasks/new")}
          >
            <Stack.Toolbar.Label>New task</Stack.Toolbar.Label>
          </Stack.Toolbar.Button>
        </Stack.Toolbar>
      )}

      <AdaptiveSplit
        primary={
          <TaskList
            emptyState={emptyState}
            // `Stack.Toolbar` renders nothing on web.
            header={
              isStacked && process.env.EXPO_OS === "web" ? (
                <Button onPress={() => router.push("/tasks/new")}>New task</Button>
              ) : undefined
            }
            tasks={tasks.data ?? []}
            onClearCompleted={() => clearCompleted.mutate()}
            onRemove={remove}
            onToggle={toggle}
          />
        }
        secondary={
          <ScreenScrollView contentClassName="max-w-2xl">
            <Surface>
              <NewTaskForm />
            </Surface>
          </ScreenScrollView>
        }
        tabletopUpper="secondary"
      />
    </>
  );
}

type TaskListRow =
  | { readonly kind: "task"; readonly task: Task }
  | { readonly kind: "completed"; readonly count: number };

type TaskListProps = {
  tasks: ReadonlyArray<Task>;
  header: ReactElement | undefined;
  /** Shown while the list has no rows: loading, failed, or empty. */
  emptyState: ReactElement;
  onToggle: (task: Task) => void;
  onRemove: (task: Task) => void;
  onClearCompleted: () => void;
};

/**
 * Open tasks first, then the completed ones under a row that clears them. One
 * keyed list, so a row that changes group moves instead of remounting.
 */
function TaskList({ tasks, header, emptyState, onToggle, onRemove, onClearCompleted }: TaskListProps) {
  const paddingClassName = useScreenPaddingClassName();
  const completed = tasks.filter((task) => task.completed);
  const rows: TaskListRow[] = tasks
    .filter((task) => !task.completed)
    .map((task): TaskListRow => ({ kind: "task", task }))
    .concat(
      completed.length > 0 ? [{ kind: "completed", count: completed.length }] : [],
      completed.map((task) => ({ kind: "task", task })),
    );

  return (
    <Animated.FlatList
      className="flex-1 bg-background"
      contentContainerClassName={`w-full max-w-2xl grow gap-2 self-center ${paddingClassName}`}
      contentInsetAdjustmentBehavior="automatic"
      data={rows}
      itemLayoutAnimation={LinearTransition}
      keyExtractor={(row) => (row.kind === "task" ? row.task.id : "completed")}
      ListEmptyComponent={<View className="pt-16">{emptyState}</View>}
      ListHeaderComponent={header}
      renderItem={({ item }) =>
        item.kind === "task" ? (
          <TaskRow task={item.task} onRemove={onRemove} onToggle={onToggle} />
        ) : (
          <Animated.View
            className="flex-row items-center justify-between pt-4 pl-4"
            entering={FadeIn}
            exiting={FadeOut}
          >
            <Typography color="muted" type="body-sm">
              {item.count} completed
            </Typography>
            <Button size="sm" variant="ghost" onPress={onClearCompleted}>
              <Button.Label className="text-accent">Clear</Button.Label>
            </Button>
          </Animated.View>
        )
      }
    />
  );
}

type TaskRowProps = {
  task: Task;
  onToggle: (task: Task) => void;
  onRemove: (task: Task) => void;
};

function TaskRow({ task, onToggle, onRemove }: TaskRowProps) {
  return (
    <Animated.View className="overflow-hidden rounded-3xl" entering={FadeIn} exiting={FadeOut}>
      <ReanimatedSwipeable
        friction={2}
        overshootRight={false}
        rightThreshold={48}
        renderRightActions={(progress) => <DeleteAction progress={progress} onPress={() => onRemove(task)} />}
        onSwipeableWillOpen={() => void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium)}
      >
        <ControlField
          accessibilityActions={[{ name: "delete", label: "Delete" }]}
          accessibilityLabel={task.title}
          accessibilityState={{ checked: task.completed }}
          className="rounded-3xl bg-surface p-4"
          isSelected={task.completed}
          role="checkbox"
          onAccessibilityAction={(event) => event.nativeEvent.actionName === "delete" && onRemove(task)}
          onSelectedChange={() => onToggle(task)}
        >
          <ControlField.Indicator>
            <Checkbox accessible={false} className="rounded-full" variant="secondary" />
          </ControlField.Indicator>
          <Typography
            className={`flex-1 ${task.completed ? "line-through" : ""}`}
            color={task.completed ? "muted" : "default"}
          >
            {task.title}
          </Typography>
        </ControlField>
      </ReanimatedSwipeable>
    </Animated.View>
  );
}

type DeleteActionProps = {
  progress: SharedValue<number>;
  onPress: () => void;
};

function DeleteAction({ progress, onPress }: DeleteActionProps) {
  // Hidden until a swipe starts, so the red never shows at a row's rounded edge.
  const actionStyle = useAnimatedStyle(() => ({ opacity: progress.get() > 0 ? 1 : 0 }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.get()),
    transform: [{ scale: 0.6 + Math.min(1, progress.get()) * 0.4 }],
  }));

  return (
    <Animated.View className="w-24 bg-danger" style={actionStyle}>
      <Pressable
        accessibilityLabel="Delete"
        accessibilityRole="button"
        className="flex-1 items-center justify-center"
        onPress={onPress}
      >
        <Animated.View style={iconStyle}>
          <SymbolView name={{ ios: "trash.fill", android: "delete", web: "delete" }} size={22} tintColor="white" />
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}
