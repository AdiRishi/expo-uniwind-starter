import { useLocalSearchParams } from "expo-router";

import { TaskDetailScreen } from "@/screens/tasks/task-detail-screen";

export default function TaskDetailRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <TaskDetailScreen taskId={id} />;
}
