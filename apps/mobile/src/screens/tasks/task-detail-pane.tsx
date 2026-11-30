import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Alert } from "heroui-native/alert";
import { Button } from "heroui-native/button";
import { FieldError } from "heroui-native/field-error";
import { useThemeColor } from "heroui-native/hooks";
import { Input } from "heroui-native/input";
import { Label } from "heroui-native/label";
import { Typography } from "heroui-native/text";
import { TextArea } from "heroui-native/text-area";
import { TextField } from "heroui-native/text-field";
import { useState } from "react";
import { Pressable, View } from "react-native";

import type { Task, TaskPriority } from "@repo/contracts";

import { getTrpcErrorMessage } from "@/lib/trpc-error";

import { PriorityPicker } from "./priority-picker";
import { useTaskMutations } from "./use-task-mutations";

type TaskDetailPaneProps = {
  task: Task;
  onDeleted: () => void;
};

/**
 * Editable task workspace shared by the wide master-detail pane and the
 * compact `/tasks/[id]` detail screen.
 */
export function TaskDetailPane({ task, onDeleted }: TaskDetailPaneProps) {
  // Keying the editor by `task.id` resets local draft fields cleanly whenever
  // the selected task changes in a two-pane layout.
  return <TaskDetailEditor key={task.id} task={task} onDeleted={onDeleted} />;
}

function TaskDetailEditor({ task, onDeleted }: TaskDetailPaneProps) {
  const router = useRouter();
  const [accentForeground, success, muted] = useThemeColor(["accent-foreground", "success", "muted"]);
  const { toggleTask, updateTask, removeTask } = useTaskMutations();

  const [title, setTitle] = useState(task.title);
  const [notes, setNotes] = useState(task.notes);
  const [priority, setPriority] = useState<TaskPriority>(task.priority);
  const [titleError, setTitleError] = useState<string | null>(null);

  const trimmedTitle = title.trim();
  const isDirty = trimmedTitle !== task.title || notes !== task.notes || priority !== task.priority;

  const save = () => {
    if (trimmedTitle.length === 0) {
      setTitleError("Title is required");
      return;
    }
    setTitleError(null);
    updateTask.mutate({ id: task.id, title: trimmedTitle, notes, priority });
  };

  const handleToggle = () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    toggleTask.mutate({ id: task.id });
  };

  const handleDelete = () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    removeTask.mutate({ id: task.id }, { onSuccess: onDeleted });
  };

  const createdDate = new Date(task.createdAt).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const mutationError = updateTask.error ?? removeTask.error;

  return (
    <View className="gap-6">
      <View className="flex-row flex-wrap items-center justify-between gap-3">
        <Pressable
          accessibilityLabel={task.completed ? "Mark task open" : "Mark task completed"}
          accessibilityRole="button"
          className={`flex-row items-center gap-2 rounded-full border px-3.5 py-2 ${
            task.completed ? "border-success/40 bg-success/10" : "border-border bg-surface"
          }`}
          onPress={handleToggle}
        >
          <SymbolView
            name={
              task.completed
                ? { ios: "checkmark.circle.fill", android: "check_circle", web: "check_circle" }
                : { ios: "circle", android: "radio_button_unchecked", web: "radio_button_unchecked" }
            }
            size={18}
            tintColor={task.completed ? success : muted}
          />
          <Typography type="body-sm" weight="medium">
            {task.completed ? "Completed" : "Open"}
          </Typography>
        </Pressable>

        <Button size="sm" onPress={() => router.push(`/tasks/focus/${task.id}`)}>
          <SymbolView name={{ ios: "timer", android: "timer", web: "timer" }} size={16} tintColor={accentForeground} />
          <Button.Label>Start focus</Button.Label>
        </Button>
      </View>

      {mutationError !== null && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {getTrpcErrorMessage(mutationError, "Couldn't update the task. Check that the API server is running.")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      )}

      <View className="gap-5 rounded-3xl border border-border bg-surface p-5">
        <TextField isInvalid={titleError !== null}>
          <Label>Title</Label>
          <Input
            accessibilityLabel="Task title"
            placeholder="Task title"
            value={title}
            onChangeText={(next) => {
              setTitle(next);
              if (titleError !== null && next.trim().length > 0) {
                setTitleError(null);
              }
            }}
          />
          {titleError !== null && <FieldError>{titleError}</FieldError>}
        </TextField>

        <TextField>
          <Label>Notes</Label>
          <TextArea
            accessibilityLabel="Task notes"
            className="min-h-28"
            placeholder="Add notes, links, or next steps"
            value={notes}
            onChangeText={setNotes}
          />
        </TextField>

        <View className="gap-2">
          <Typography type="body-sm" weight="medium">
            Priority
          </Typography>
          <PriorityPicker value={priority} onChange={setPriority} />
        </View>

        <Button isDisabled={!isDirty || updateTask.isPending} onPress={save}>
          <Button.Label>{updateTask.isPending ? "Saving..." : "Save changes"}</Button.Label>
        </Button>
      </View>

      <View className="flex-row items-center justify-between px-1">
        <Typography color="muted" type="body-sm">
          Added {createdDate}
        </Typography>
        <Button isDisabled={removeTask.isPending} size="sm" variant="ghost" onPress={handleDelete}>
          <Button.Label className="text-danger">{removeTask.isPending ? "Deleting..." : "Delete task"}</Button.Label>
        </Button>
      </View>
    </View>
  );
}
