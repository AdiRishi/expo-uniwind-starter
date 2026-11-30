import type { ReactNode } from "react";
import { View } from "react-native";

import { useAdaptiveLayout } from "@/lib/hinge";

import { ScreenScrollView } from "./screen-scroll-view";

type AdaptiveSplitProps = {
  primary: ReactNode;
  secondary: ReactNode;
  /**
   * What the `stacked` layout shows. `"both"` scrolls the panes as one column.
   * `"primary"` shows only `primary`, for screens that reach `secondary`
   * another way, such as a sheet.
   */
  stacked?: "both" | "primary";
  /**
   * Which pane sits on the upright half in tabletop posture. Put a form there,
   * because the keyboard opens over the flat half.
   */
  tabletopUpper?: "primary" | "secondary";
  /** Classes for each pane's content column, such as its maximum width. */
  contentClassName?: string;
};

/**
 * Two scrolling panes that follow `useAdaptiveLayout()`: one column on phones,
 * two columns on wide windows, and a top and a bottom half on a foldable in
 * tabletop posture, with a gap over the hinge.
 */
export function AdaptiveSplit({
  primary,
  secondary,
  stacked = "both",
  tabletopUpper = "primary",
  contentClassName = "",
}: AdaptiveSplitProps) {
  const layout = useAdaptiveLayout();

  if (layout === "stacked") {
    return (
      <ScreenScrollView className={contentClassName}>
        {primary}
        {stacked === "both" && secondary}
      </ScreenScrollView>
    );
  }

  const isTabletop = layout === "tabletop";
  const direction = isTabletop ? (tabletopUpper === "primary" ? "flex-col" : "flex-col-reverse") : "flex-row";

  // Side-by-side and tabletop render the same tree, so folding a device
  // between them keeps each pane's scroll position and state.
  return (
    <View className={`flex-1 bg-background ${direction}`}>
      <ScreenScrollView className={contentClassName} safeHorizontalEdges={isTabletop ? "both" : "left"}>
        {primary}
      </ScreenScrollView>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={isTabletop ? "h-12 items-center justify-center" : "w-6"}
      >
        {isTabletop && <View className="h-1 w-10 rounded-full bg-border" />}
      </View>
      <ScreenScrollView className={contentClassName} safeHorizontalEdges={isTabletop ? "both" : "right"}>
        {secondary}
      </ScreenScrollView>
    </View>
  );
}
