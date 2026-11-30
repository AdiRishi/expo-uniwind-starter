import * as Haptics from "expo-haptics";
import { Typography } from "heroui-native/text";
import { Pressable, View } from "react-native";

import type { TaskPriority } from "@repo/contracts";

const PRIORITIES: readonly { readonly value: TaskPriority; readonly label: string; readonly dotClassName: string }[] = [
  { value: "low", label: "Low", dotClassName: "bg-muted" },
  { value: "normal", label: "Normal", dotClassName: "bg-accent" },
  { value: "high", label: "High", dotClassName: "bg-warning" },
];

type PriorityPickerProps = {
  value: TaskPriority;
  onChange: (priority: TaskPriority) => void;
};

export function PriorityPicker({ value, onChange }: PriorityPickerProps) {
  return (
    <View accessibilityRole="radiogroup" className="flex-row gap-2">
      {PRIORITIES.map((option) => {
        const isSelected = value === option.value;

        return (
          <Pressable
            key={option.value}
            accessibilityLabel={`${option.label} priority`}
            accessibilityRole="radio"
            accessibilityState={{ selected: isSelected, checked: isSelected }}
            className={`flex-1 flex-row items-center justify-center gap-2 rounded-xl border py-2.5 ${
              isSelected ? "border-accent bg-accent/10" : "border-border bg-surface"
            }`}
            onPress={() => {
              void Haptics.selectionAsync();
              onChange(option.value);
            }}
          >
            <View className={`size-2 rounded-full ${option.dotClassName}`} />
            <Typography color={isSelected ? "default" : "muted"} type="body-sm" weight="medium">
              {option.label}
            </Typography>
          </Pressable>
        );
      })}
    </View>
  );
}
