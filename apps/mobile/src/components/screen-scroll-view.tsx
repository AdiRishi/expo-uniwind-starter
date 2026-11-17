import type { ReactNode } from "react";
import { ScrollView, View } from "react-native";

type ScreenScrollViewProps = {
  /** Classes for the content column, such as its maximum width. */
  className?: string;
  children: ReactNode;
};

/**
 * The scrolling body of a screen inside a native stack.
 *
 * The scroll view insets its content for the header and tab bar. It does not
 * inset for the left and right safe areas, such as the iPhone Duo side rail
 * or a landscape notch, so the content container pads for them.
 */
export function ScreenScrollView({ className = "", children }: ScreenScrollViewProps) {
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-safe-offset-4 py-6"
      contentInsetAdjustmentBehavior="automatic"
    >
      <View className={`w-full gap-6 self-center ${className}`}>{children}</View>
    </ScrollView>
  );
}
