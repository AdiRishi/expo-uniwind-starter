import { useRouter } from "expo-router";
import { Button } from "heroui-native/button";
import { Spinner } from "heroui-native/spinner";
import { Typography } from "heroui-native/text";
import { View } from "react-native";

import { ScreenScrollView } from "@/components/screen-scroll-view";
import { useScreenQuery } from "@/lib/react-query";
import { useTRPC } from "@/lib/trpc";

import { TaskDetailPane } from "./task-detail-pane";

type TaskDetailScreenProps = {
  taskId: string;
};

export function TaskDetailScreen({ taskId }: TaskDetailScreenProps) {
  const trpc = useTRPC();
  const router = useRouter();
  const tasks = useScreenQuery(trpc.tasks.list.queryOptions());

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
          <Typography align="center" color="muted">
            This task may have been cleared or deleted.
          </Typography>
          <Button variant="secondary" onPress={() => router.back()}>
            Back to tasks
          </Button>
        </View>
      </ScreenScrollView>
    );
  }

  return (
    <ScreenScrollView className="max-w-2xl">
      <TaskDetailPane task={task} onDeleted={() => router.back()} />
    </ScreenScrollView>
  );
}
