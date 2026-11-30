import type { ReactNode } from "react";
import { View } from "react-native";

import { useAdaptiveLayout } from "@/lib/hinge";

import { ScreenEdgesContext, type ScreenEdges } from "./screen-padding";

type AdaptiveSplitProps = {
  /** The pane a phone shows on its own. */
  primary: ReactNode;
  /** The pane that joins `primary` on wide windows and in tabletop posture. */
  secondary: ReactNode;
  /**
   * Which pane sits on the upright half in tabletop posture. Put a form there,
   * because the keyboard opens over the flat half.
   */
  tabletopUpper?: "primary" | "secondary";
};

const WHOLE_WINDOW: ScreenEdges = { top: true, left: true, right: true };
const LEFT_COLUMN: ScreenEdges = { top: true, left: true, right: false };
const RIGHT_COLUMN: ScreenEdges = { top: true, left: false, right: true };
const LOWER_HALF: ScreenEdges = { top: false, left: true, right: true };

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

  const primaryEdges = isStacked
    ? WHOLE_WINDOW
    : isTabletop
      ? isPrimaryUpper
        ? WHOLE_WINDOW
        : LOWER_HALF
      : LEFT_COLUMN;
  const secondaryEdges = isTabletop ? (isPrimaryUpper ? LOWER_HALF : WHOLE_WINDOW) : RIGHT_COLUMN;
  const direction = isTabletop ? (isPrimaryUpper ? "flex-col" : "flex-col-reverse") : "flex-row";

  // Every layout renders the same tree and only hides `secondary` on phones,
  // so folding or unfolding a device keeps each pane's scroll position and
  // state. A scroll view that mounts after its screen appears also misses the
  // iOS header inset.
  return (
    <View className={`flex-1 bg-background ${direction}`}>
      <ScreenEdgesContext value={primaryEdges}>{primary}</ScreenEdgesContext>
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        className={isStacked ? "hidden" : isTabletop ? "h-12 items-center justify-center" : "w-6"}
      >
        {isTabletop && <View className="h-1 w-10 rounded-full bg-border" />}
      </View>
      <View
        accessibilityElementsHidden={isStacked}
        importantForAccessibility={isStacked ? "no-hide-descendants" : "auto"}
        className={isStacked ? "hidden" : "flex-1"}
      >
        <ScreenEdgesContext value={secondaryEdges}>{secondary}</ScreenEdgesContext>
      </View>
    </View>
  );
}
