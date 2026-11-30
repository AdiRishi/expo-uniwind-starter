import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Button } from "heroui-native/button";
import { useThemeColor } from "heroui-native/hooks";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { useEffect, useState } from "react";
import { Pressable, View } from "react-native";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useScreenQuery } from "@/lib/react-query";
import { useTRPC } from "@/lib/trpc";

import { ProgressRing } from "./progress-ring";
import { useTaskMutations } from "./use-task-mutations";

const DURATION_PRESETS = [
  { label: "15 min", seconds: 15 * 60 },
  { label: "25 min", seconds: 25 * 60 },
  { label: "45 min", seconds: 45 * 60 },
] as const;

const DEFAULT_SECONDS = DURATION_PRESETS[1].seconds;

function formatClock(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

type TaskFocusScreenProps = {
  taskId: string;
};

/**
 * Countdown focus session built for every form factor.
 *
 * In tabletop posture on iPhone Duo and Android foldables, the progress ring
 * and task summary sit on the angled upper screen while the controls stay on
 * the flat lower deck away from the hinge.
 */
export function TaskFocusScreen({ taskId }: TaskFocusScreenProps) {
  const trpc = useTRPC();
  const router = useRouter();
  const { layoutMode } = useAdaptiveLayout();
  const [successColor] = useThemeColor(["success"]);
  const tasks = useScreenQuery(trpc.tasks.list.queryOptions());
  const { toggleTask } = useTaskMutations();

  const [durationSeconds, setDurationSeconds] = useState<number>(DEFAULT_SECONDS);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(DEFAULT_SECONDS);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!isRunning) {
      return;
    }
    const interval = setInterval(() => {
      setRemainingSeconds((current) => {
        if (current <= 1) {
          setIsRunning(false);
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          return 0;
        }
        return current - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isRunning]);

  if (tasks.isPending) {
    return (
      <ScreenScrollView className="max-w-2xl">
        <Spinner className="mt-16 self-center" />
      </ScreenScrollView>
    );
  }

  const task = tasks.data?.find((item) => item.id === taskId);

  if (task === undefined) {
    return (
      <ScreenScrollView className="max-w-2xl">
        <View className="mt-16 items-center gap-4">
          <Typography type="h4">Task not found</Typography>
          <Button variant="secondary" onPress={() => router.back()}>
            Back to tasks
          </Button>
        </View>
      </ScreenScrollView>
    );
  }

  const elapsedFraction = durationSeconds === 0 ? 1 : (durationSeconds - remainingSeconds) / durationSeconds;
  const isFinished = remainingSeconds === 0;
  const statusLabel = isFinished
    ? "Session complete"
    : isRunning
      ? "Focusing"
      : remainingSeconds < durationSeconds
        ? "Paused"
        : "Ready";

  const selectPreset = (seconds: number) => {
    void Haptics.selectionAsync();
    setIsRunning(false);
    setDurationSeconds(seconds);
    setRemainingSeconds(seconds);
  };

  const toggleRunning = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    if (remainingSeconds === 0) {
      setRemainingSeconds(durationSeconds);
      setIsRunning(true);
      return;
    }
    setIsRunning((running) => !running);
  };

  const resetTimer = () => {
    void Haptics.selectionAsync();
    setIsRunning(false);
    setRemainingSeconds(durationSeconds);
  };

  const markComplete = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setIsRunning(false);
    toggleTask.mutate({ id: task.id });
  };

  const displayPane = (
    <View className="flex-1 items-center justify-center gap-5 py-6 px-safe-offset-6">
      <ProgressRing
        progress={elapsedFraction}
        size={layoutMode === "tabletop" ? 172 : 212}
        strokeWidth={10}
        tone={task.completed || isFinished ? "success" : "accent"}
      >
        <View className="items-center gap-1">
          <Typography className="text-4xl font-bold tracking-tight tabular-nums">
            {formatClock(remainingSeconds)}
          </Typography>
          <Typography color="muted" type="body-sm">
            {statusLabel}
          </Typography>
        </View>
      </ProgressRing>

      <View className="max-w-md items-center gap-1.5">
        <Typography align="center" type="h3">
          {task.title}
        </Typography>
        {task.notes.length > 0 && (
          <Typography align="center" color="muted" numberOfLines={2} type="body-sm">
            {task.notes}
          </Typography>
        )}
      </View>
    </View>
  );

  const controlsContent = (
    <View className="w-full max-w-md gap-5 self-center">
      <View className="flex-row gap-2">
        {DURATION_PRESETS.map((preset) => {
          const isSelected = durationSeconds === preset.seconds;
          return (
            <Pressable
              key={preset.seconds}
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              className={`flex-1 items-center rounded-xl border py-2.5 ${
                isSelected ? "border-accent bg-accent/10" : "border-border bg-surface"
              }`}
              onPress={() => selectPreset(preset.seconds)}
            >
              <Typography color={isSelected ? "default" : "muted"} type="body-sm" weight="medium">
                {preset.label}
              </Typography>
            </Pressable>
          );
        })}
      </View>

      <View className="flex-row gap-3">
        <Button className="flex-1" onPress={toggleRunning}>
          <Button.Label>{isRunning ? "Pause" : isFinished ? "Restart" : "Start focus"}</Button.Label>
        </Button>
        <Button variant="secondary" onPress={resetTimer}>
          Reset
        </Button>
      </View>

      <Button variant={task.completed ? "secondary" : "ghost"} onPress={markComplete}>
        {task.completed && (
          <SymbolView
            name={{ ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }}
            size={18}
            tintColor={successColor}
          />
        )}
        <Button.Label>{task.completed ? "Completed" : "Mark task complete"}</Button.Label>
      </Button>
    </View>
  );

  const isSideBySide = layoutMode === "split" || layoutMode === "book";
  const controlsPane =
    layoutMode === "compact" ? (
      controlsContent
    ) : (
      <ScreenScrollView className="justify-center" safeHorizontalEdges={isSideBySide ? "right" : "both"}>
        {controlsContent}
      </ScreenScrollView>
    );

  return <AdaptiveSplit mode="both" primary={displayPane} secondary={controlsPane} />;
}
