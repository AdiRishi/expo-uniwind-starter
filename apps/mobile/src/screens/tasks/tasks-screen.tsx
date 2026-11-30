import AddIcon from "@expo/material-symbols/add.xml";
import * as Haptics from "expo-haptics";
import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Button } from "heroui-native/button";
import { Checkbox } from "heroui-native/checkbox";
import { useThemeColor } from "heroui-native/hooks";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { useState } from "react";
import { Pressable, View } from "react-native";
import Animated, { FadeIn, FadeOut, LinearTransition } from "react-native-reanimated";

import type { Task } from "@repo/contracts";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useScreenQuery } from "@/lib/react-query";
import { useTRPC } from "@/lib/trpc";
import { getTrpcErrorMessage } from "@/lib/trpc-error";

import { ProgressRing } from "./progress-ring";
import { TaskDetailPane } from "./task-detail-pane";
import { useTaskMutations } from "./use-task-mutations";

type TaskFilter = "all" | "open" | "done";

const FILTERS: readonly { readonly value: TaskFilter; readonly label: string }[] = [
  { value: "all", label: "All" },
  { value: "open", label: "Open" },
  { value: "done", label: "Done" },
];

export function TasksScreen() {
  const trpc = useTRPC();
  const router = useRouter();
  const { layoutMode } = useAdaptiveLayout();
  const tasks = useScreenQuery(trpc.tasks.list.queryOptions());
  const { toggleTask, clearCompleted } = useTaskMutations();

  const [filter, setFilter] = useState<TaskFilter>("all");
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const isSideBySide = layoutMode === "split" || layoutMode === "book";

  const toggle = (task: Task) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTask.mutate({ id: task.id });
  };

  const openTask = (task: Task) => {
    void Haptics.selectionAsync();
    if (layoutMode === "compact") {
      router.push(`/tasks/${task.id}`);
      return;
    }
    setSelectedTaskId(task.id);
  };

  const allTasks = tasks.data ?? [];
  const openTasks = allTasks.filter((task) => !task.completed);
  const completedTasks = allTasks.filter((task) => task.completed);

  const activeTask = allTasks.find((task) => task.id === selectedTaskId) ?? openTasks[0] ?? allTasks[0] ?? null;

  const listPane = (
    <ScreenScrollView
      className={layoutMode === "compact" ? "max-w-2xl" : ""}
      safeHorizontalEdges={isSideBySide ? "left" : "both"}
    >
      {/* `Stack.Toolbar` renders nothing on web. */}
      {process.env.EXPO_OS === "web" && <Button onPress={() => router.push("/tasks/new")}>New task</Button>}

      {tasks.isPending ? (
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
      ) : allTasks.length === 0 ? (
        <View className="mt-16 items-center gap-2">
          <Typography type="h4">No tasks yet</Typography>
          <Typography color="muted">Add one to get started.</Typography>
        </View>
      ) : (
        <View className="gap-5">
          <TaskSummaryCard completedCount={completedTasks.length} totalCount={allTasks.length} />
          <FilterControl value={filter} onChange={setFilter} />
          <TaskList
            filter={filter}
            selectedTaskId={layoutMode === "compact" ? null : (activeTask?.id ?? null)}
            tasks={allTasks}
            onClearCompleted={() => clearCompleted.mutate()}
            onOpen={openTask}
            onToggle={toggle}
          />
        </View>
      )}
    </ScreenScrollView>
  );

  const detailPane = (
    <ScreenScrollView className="max-w-2xl" safeHorizontalEdges={isSideBySide ? "right" : "both"}>
      {activeTask ? (
        <TaskDetailPane task={activeTask} onDeleted={() => setSelectedTaskId(null)} />
      ) : (
        <View className="mt-16 items-center gap-2">
          <Typography type="h4">Select a task</Typography>
          <Typography align="center" color="muted">
            Pick a task to edit its notes, adjust priority, or start a focus session.
          </Typography>
        </View>
      )}
    </ScreenScrollView>
  );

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

      <AdaptiveSplit mode="list-detail" primary={listPane} secondary={detailPane} />
    </>
  );
}

type TaskSummaryCardProps = {
  completedCount: number;
  totalCount: number;
};

function TaskSummaryCard({ completedCount, totalCount }: TaskSummaryCardProps) {
  const remaining = totalCount - completedCount;
  const progress = totalCount === 0 ? 0 : completedCount / totalCount;
  const allDone = totalCount > 0 && remaining === 0;

  return (
    <View className="flex-row items-center gap-4 rounded-2xl border border-border bg-surface p-4">
      <ProgressRing progress={progress} size={46} strokeWidth={5} tone={allDone ? "success" : "accent"}>
        <Typography className="text-xs font-semibold tabular-nums">{Math.round(progress * 100)}%</Typography>
      </ProgressRing>
      <View className="flex-1 gap-0.5">
        <Typography weight="semibold">
          {allDone ? "All caught up" : `${remaining} ${remaining === 1 ? "task" : "tasks"} remaining`}
        </Typography>
        <Typography color="muted" type="body-sm">
          {completedCount} of {totalCount} done
        </Typography>
      </View>
    </View>
  );
}

type FilterControlProps = {
  value: TaskFilter;
  onChange: (next: TaskFilter) => void;
};

function FilterControl({ value, onChange }: FilterControlProps) {
  return (
    <View accessibilityRole="tablist" className="flex-row rounded-xl bg-surface-secondary p-1">
      {FILTERS.map((option) => {
        const isSelected = value === option.value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            className={`flex-1 items-center rounded-lg py-1.5 ${isSelected ? "bg-segment" : ""}`}
            onPress={() => {
              void Haptics.selectionAsync();
              onChange(option.value);
            }}
          >
            <Typography
              className={isSelected ? "text-segment-foreground" : "text-muted"}
              type="body-sm"
              weight={isSelected ? "semibold" : "medium"}
            >
              {option.label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}

type TaskListProps = {
  tasks: ReadonlyArray<Task>;
  filter: TaskFilter;
  selectedTaskId: string | null;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
  onClearCompleted: () => void;
};

/** Open tasks first, then completed tasks under a row that clears them. */
function TaskList({ tasks, filter, selectedTaskId, onToggle, onOpen, onClearCompleted }: TaskListProps) {
  const open = filter === "done" ? [] : tasks.filter((task) => !task.completed);
  const completed = filter === "open" ? [] : tasks.filter((task) => task.completed);

  if (open.length === 0 && completed.length === 0) {
    return (
      <View className="items-center gap-1 py-10">
        <Typography type="h4">{filter === "open" ? "Nothing open" : "Nothing completed yet"}</Typography>
        <Typography color="muted">
          {filter === "open" ? "Every task is checked off." : "Completed tasks appear here."}
        </Typography>
      </View>
    );
  }

  return (
    // One keyed list, so a row that changes group moves instead of remounting.
    <View className="gap-2.5">
      {[
        ...open.map((task) => (
          <TaskRow
            key={task.id}
            isSelected={selectedTaskId === task.id}
            task={task}
            onOpen={onOpen}
            onToggle={onToggle}
          />
        )),
        completed.length > 0 && (
          <Animated.View
            key="completed"
            className="flex-row items-center justify-between pt-3 pl-2"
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
        ...completed.map((task) => (
          <TaskRow
            key={task.id}
            isSelected={selectedTaskId === task.id}
            task={task}
            onOpen={onOpen}
            onToggle={onToggle}
          />
        )),
      ]}
    </View>
  );
}

type TaskRowProps = {
  task: Task;
  isSelected: boolean;
  onToggle: (task: Task) => void;
  onOpen: (task: Task) => void;
};

function TaskRow({ task, isSelected, onToggle, onOpen }: TaskRowProps) {
  const muted = useThemeColor("muted");

  return (
    <Animated.View entering={FadeIn} exiting={FadeOut} layout={LinearTransition}>
      <View
        className={`flex-row items-center rounded-2xl border bg-surface ${
          isSelected ? "border-accent bg-accent/5" : "border-border"
        }`}
      >
        <Pressable
          accessibilityLabel={task.title}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          className="py-4 pr-2 pl-4"
          onPress={() => onToggle(task)}
        >
          <View pointerEvents="none">
            <Checkbox accessible={false} className="rounded-full" isSelected={task.completed} variant="secondary" />
          </View>
        </Pressable>

        <Pressable
          accessibilityLabel={`Open ${task.title}`}
          accessibilityRole="button"
          className="flex-1 flex-row items-center gap-3 py-3.5 pr-4 pl-1"
          onPress={() => onOpen(task)}
        >
          <View className="flex-1 gap-0.5">
            <View className="flex-row items-center gap-2">
              <Typography
                className={`flex-1 ${task.completed ? "line-through" : ""}`}
                color={task.completed ? "muted" : "default"}
                weight="medium"
              >
                {task.title}
              </Typography>
              {task.priority === "high" && !task.completed && (
                <View className="flex-row items-center gap-1 rounded-full bg-warning/15 px-2 py-0.5">
                  <View className="size-1.5 rounded-full bg-warning" />
                  <Typography className="text-xs text-warning" weight="medium">
                    High
                  </Typography>
                </View>
              )}
            </View>
            {task.notes.length > 0 && (
              <Typography color="muted" numberOfLines={1} type="body-sm">
                {task.notes}
              </Typography>
            )}
          </View>

          <SymbolView
            name={{ ios: "chevron.right", android: "chevron_right", web: "chevron_right" }}
            size={14}
            tintColor={muted}
          />
        </Pressable>
      </View>
    </Animated.View>
  );
}
