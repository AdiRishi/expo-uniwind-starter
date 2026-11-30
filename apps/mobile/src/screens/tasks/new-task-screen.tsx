import { useRouter } from "expo-router";
import { View } from "react-native";

import { NewTaskForm } from "./new-task-form";

export function NewTaskScreen() {
  const router = useRouter();

  return (
    <View className="pt-8 px-safe-offset-5 pb-safe-offset-5">
      <NewTaskForm autoFocus onCreated={() => router.back()} />
    </View>
  );
}
