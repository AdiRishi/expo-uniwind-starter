import { useLocalSearchParams } from "expo-router";

import { TaskFocusScreen } from "@/screens/tasks/task-focus-screen";

export default function TaskFocusRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();

  return <TaskFocusScreen taskId={id} />;
}
