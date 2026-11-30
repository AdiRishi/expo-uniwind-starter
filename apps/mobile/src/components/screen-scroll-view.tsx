import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

type SafeHorizontalEdges = "both" | "left" | "right" | "none";

type ScreenScrollViewProps = {
  /** Classes for the content column, such as its maximum width. */
  className?: string;
  /** Which horizontal edges receive safe-area padding. Defaults to `"both"`. */
  safeHorizontalEdges?: SafeHorizontalEdges;
  children: ReactNode;
};

const HORIZONTAL_PADDING: Record<SafeHorizontalEdges, string> = {
  both: "px-safe-offset-4",
  left: "pl-safe-offset-4 pr-4",
  right: "pl-4 pr-safe-offset-4",
  none: "px-4",
};

/**
 * The scrolling body of a screen inside native tabs or a native stack.
 *
 * The scroll view insets its content for the status bar, header, and tab bar.
 * It does not inset for the left and right safe areas, such as the iPhone Duo
 * side rail or a landscape notch, so the content container pads for them.
 */
export function ScreenScrollView({ className = "", safeHorizontalEdges = "both", children }: ScreenScrollViewProps) {
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName={`grow py-6 ${HORIZONTAL_PADDING[safeHorizontalEdges]}`}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode="interactive"
      keyboardShouldPersistTaps="handled"
    >
      <View className={`w-full flex-1 gap-6 self-center ${className}`}>{children}</View>
    </ScrollView>
  );
}
