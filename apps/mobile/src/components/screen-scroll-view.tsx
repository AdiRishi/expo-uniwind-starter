import { ScrollView, View, type ScrollViewProps } from "react-native";

import { useScreenPaddingClassName } from "./screen-padding";

type ScreenScrollViewProps = Omit<ScrollViewProps, "contentContainerClassName"> & {
  /** Classes for the content column, such as its maximum width. */
  contentClassName?: string;
};

/**
 * The scrolling body of a screen inside native tabs, a native stack, or an
 * `AdaptiveSplit` pane. It pads its content with `useScreenPaddingClassName()`
 * and keeps a focused field above the keyboard. Other `ScrollView` props pass
 * through.
 */
export function ScreenScrollView({ className = "", contentClassName = "", children, ...props }: ScreenScrollViewProps) {
  const paddingClassName = useScreenPaddingClassName();

  return (
    <ScrollView
      automaticallyAdjustKeyboardInsets
      className={`flex-1 bg-background ${className}`}
      contentContainerClassName={`grow ${paddingClassName}`}
      contentInsetAdjustmentBehavior="automatic"
      keyboardDismissMode={process.env.EXPO_OS === "ios" ? "interactive" : "on-drag"}
      keyboardShouldPersistTaps="handled"
      {...props}
    >
      <View className={`w-full flex-1 gap-6 self-center ${contentClassName}`}>{children}</View>
    </ScrollView>
  );
}
