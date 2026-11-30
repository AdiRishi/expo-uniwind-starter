import AddIcon from "@expo/material-symbols/add.xml";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Button } from "heroui-native/button";
import { Checkbox } from "heroui-native/checkbox";
import { ControlField } from "heroui-native/control-field";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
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
import { useAdaptiveLayout } from "@/lib/hinge";
import { useScreenQuery } from "@/lib/react-query";
import { useTRPC } from "@/lib/trpc";
import { getTrpcErrorMessage } from "@/lib/trpc-error";

import { NewTaskForm } from "./new-task-form";
import { useTaskMutations } from "./use-task-mutations";

export function TasksScreen() {
  const trpc = useTRPC();
  const router = useRouter();
  const layout = useAdaptiveLayout();
  const tasks = useScreenQuery(trpc.tasks.list.queryOptions());
  const { toggleTask, removeTask, clearCompleted } = useTaskMutations();

  const toggle = (task: Task) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTask.mutate({ id: task.id });
  };

  const remove = (task: Task) => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    removeTask.mutate({ id: task.id });
  };

  // Phones open the form in a sheet. Wider windows show it beside the list.
  const isStacked = layout === "stacked";

  const list = tasks.isPending ? (
    <Spinner className="mt-16 self-center" />
  ) : tasks.isError ? (
    <View className="mt-16 items-center gap-4">
      <Typography align="center" color="muted">
        {getTrpcErrorMessage(tasks.error, "Couldn't load tasks. Check that the API server is running.")}
      </Typography>
      <Button variant="secondary" onPress={() => void tasks.refetch()}>
        Try again
      </Button>
    </View>
  ) : tasks.data.length === 0 ? (
    <View className="mt-16 items-center gap-1">
      <Typography type="h4">No tasks yet</Typography>
      <Typography color="muted">{isStacked ? "Add one to get started." : "Add one with the form."}</Typography>
    </View>
  ) : (
    <TaskList tasks={tasks.data} onClearCompleted={() => clearCompleted.mutate()} onRemove={remove} onToggle={toggle} />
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
        contentClassName="max-w-2xl"
        primary={
          <>
            {/* `Stack.Toolbar` renders nothing on web. */}
            {isStacked && process.env.EXPO_OS === "web" && (
              <Button onPress={() => router.push("/tasks/new")}>New task</Button>
            )}
            {list}
          </>
        }
        secondary={
          <View className="rounded-3xl bg-surface p-5">
            <NewTaskForm />
          </View>
        }
        stacked="primary"
        tabletopUpper="secondary"
      />
    </>
  );
}

type TaskListProps = {
  tasks: ReadonlyArray<Task>;
  onToggle: (task: Task) => void;
  onRemove: (task: Task) => void;
  onClearCompleted: () => void;
};

/** Open tasks first, then the completed ones under a row that clears them. */
function TaskList({ tasks, onToggle, onRemove, onClearCompleted }: TaskListProps) {
  const open = tasks.filter((task) => !task.completed);
  const completed = tasks.filter((task) => task.completed);

  return (
    // One keyed list, so a row that changes group moves instead of remounting.
    <View className="gap-2">
      {[
        ...open.map((task) => <TaskRow key={task.id} task={task} onRemove={onRemove} onToggle={onToggle} />),
        completed.length > 0 && (
          <Animated.View
            key="completed"
            className="flex-row items-center justify-between pt-4 pl-4"
            entering={FadeIn}
            exiting={FadeOut}
            layout={LinearTransition}
          >
            <Typography color="muted" type="body-sm">
              {completed.length} completed
            </Typography>
            <Button size="sm" variant="ghost" onPress={onClearCompleted}>
              <Button.Label className="text-accent">Clear</Button.Label>
            </Button>
          </Animated.View>
        ),
        ...completed.map((task) => <TaskRow key={task.id} task={task} onRemove={onRemove} onToggle={onToggle} />),
      ]}
    </View>
  );
}

type TaskRowProps = {
  task: Task;
  onToggle: (task: Task) => void;
  onRemove: (task: Task) => void;
};

function TaskRow({ task, onToggle, onRemove }: TaskRowProps) {
  return (
    <Animated.View
      className="overflow-hidden rounded-3xl"
      entering={FadeIn}
      exiting={FadeOut}
      layout={LinearTransition}
    >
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
  const iconStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, progress.get()),
    transform: [{ scale: 0.6 + Math.min(1, progress.get()) * 0.4 }],
  }));

  return (
    <Pressable
      accessibilityLabel="Delete"
      accessibilityRole="button"
      className="w-24 items-center justify-center bg-danger"
      onPress={onPress}
    >
      <Animated.View style={iconStyle}>
        <SymbolView name={{ ios: "trash.fill", android: "delete", web: "delete" }} size={22} tintColor="white" />
      </Animated.View>
    </Pressable>
  );
}
