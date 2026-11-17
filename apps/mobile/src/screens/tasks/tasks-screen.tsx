import AddIcon from "@expo/material-symbols/add.xml";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Stack, useRouter } from "expo-router";
import { SymbolView } from "expo-symbols";
import { Button } from "heroui-native/button";
import { Card } from "heroui-native/card";
import { Checkbox } from "heroui-native/checkbox";
import { useThemeColor } from "heroui-native/hooks";
import { Separator } from "heroui-native/separator";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { Fragment } from "react";
import { View } from "react-native";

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

  const refetchTasks = () => queryClient.invalidateQueries(trpc.tasks.list.queryFilter());
  const toggleTask = useMutation(trpc.tasks.toggle.mutationOptions({ onSettled: refetchTasks }));
  const deleteTask = useMutation(trpc.tasks.delete.mutationOptions({ onSettled: refetchTasks }));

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
          <Spinner className="self-center" />
        ) : tasks.isError ? (
          <Card>
            <Card.Body className="items-center gap-3">
              <Typography color="muted" align="center">
                {getTrpcErrorMessage(tasks.error, "Couldn't load tasks. Check that the API server is running.")}
              </Typography>
              <Button variant="secondary" size="sm" onPress={() => void tasks.refetch()}>
                Try again
              </Button>
            </Card.Body>
          </Card>
        ) : tasks.data.length === 0 ? (
          <Typography color="muted" align="center">
            No tasks yet.
          </Typography>
        ) : (
          <Card className="p-0">
            {tasks.data.map((task, index) => (
              <Fragment key={task.id}>
                {index > 0 && <Separator />}
                <TaskRow
                  task={task}
                  onToggle={() => toggleTask.mutate({ id: task.id })}
                  onDelete={() => deleteTask.mutate({ id: task.id })}
                />
              </Fragment>
            ))}
          </Card>
        )}
      </ScreenScrollView>
    </>
  );
}

type TaskRowProps = {
  task: Task;
  onToggle: () => void;
  onDelete: () => void;
};

function TaskRow({ task, onToggle, onDelete }: TaskRowProps) {
  const danger = useThemeColor("danger");

  return (
    <View className="flex-row items-center gap-3 px-4 py-3">
      <Checkbox accessibilityLabel={task.title} isSelected={task.completed} onSelectedChange={onToggle} />
      <Typography className={task.completed ? "flex-1 text-muted line-through" : "flex-1"}>{task.title}</Typography>
      <Button accessibilityLabel={`Delete ${task.title}`} isIconOnly size="sm" variant="ghost" onPress={onDelete}>
        <SymbolView name={{ ios: "trash", android: "delete", web: "delete" }} size={18} tintColor={danger} />
      </Button>
    </View>
  );
}
