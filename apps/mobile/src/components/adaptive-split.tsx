import { Activity, use, type ReactNode } from "react";
import { View } from "react-native";

import { useAdaptiveLayout } from "@/lib/hinge";

import { ScreenEdgesContext } from "./screen-padding";

type AdaptiveSplitProps = {
  /** The pane a phone shows on its own. */
  primary: ReactNode;
  /**
   * The pane that joins `primary` on wide windows and in tabletop posture. On
   * phones it stays mounted but hidden, with its effects and queries paused.
   */
  secondary: ReactNode;
  /**
   * Which pane sits on the upright half in tabletop posture. Put a form there,
   * because the keyboard opens over the flat half.
   */
  tabletopUpper?: "primary" | "secondary";
};

/**
 * Arranges two panes by `useAdaptiveLayout()`: `primary` alone on phones, two
 * columns on wide windows, and a top and a bottom half on a foldable in
 * tabletop posture, with a gap over the hinge. Each pane renders its own body,
 * such as a `ScreenScrollView` or a list padded with
 * `useScreenPaddingClassName()`.
 */
export function AdaptiveSplit({ primary, secondary, tabletopUpper = "primary" }: AdaptiveSplitProps) {
  const layout = useAdaptiveLayout();
  const isStacked = layout === "stacked";
  const isTabletop = layout === "tabletop";
  const isPrimaryUpper = tabletopUpper === "primary";

  const screen = use(ScreenEdgesContext);
  const lowerHalf = { ...screen, top: false };
  const primaryEdges = isStacked
    ? screen
    : isTabletop
      ? isPrimaryUpper
        ? screen
        : lowerHalf
      : { ...screen, right: false };
  const secondaryEdges = isTabletop ? (isPrimaryUpper ? lowerHalf : screen) : { ...screen, left: false };
  const direction = isTabletop ? (isPrimaryUpper ? "flex-col" : "flex-col-reverse") : "flex-row";

  // Every layout renders the same tree and only hides `secondary` on phones,
  // so folding or unfolding a device keeps each pane's scroll position and
  // state. A scroll view that mounts after its screen appears would also miss
  // the iOS header inset.
  return (
    <View className={`flex-1 bg-background ${direction}`}>
      <View className="flex-1">
        <ScreenEdgesContext value={primaryEdges}>{primary}</ScreenEdgesContext>
      </View>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={isStacked ? "hidden" : isTabletop ? "h-12 items-center justify-center" : "w-6"}
      >
        {isTabletop && <View className="h-1 w-10 rounded-full bg-border" />}
      </View>
      <View className={isStacked ? "hidden" : "flex-1"}>
        <Activity mode={isStacked ? "hidden" : "visible"}>
          <ScreenEdgesContext value={secondaryEdges}>{secondary}</ScreenEdgesContext>
        </Activity>
      </View>
    </View>
  );
}
