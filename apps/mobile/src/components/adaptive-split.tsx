import type { ReactNode } from "react";
import { View } from "react-native";

import { useAdaptiveLayout } from "@/lib/hinge";

import { ScreenScrollView } from "./screen-scroll-view";

type AdaptiveSplitProps = {
  /**
   * - `"both"` always shows primary and secondary (stacked in a scroll view on
   *   compact phones, side by side on wide screens and book posture, top/bottom
   *   around the crease in tabletop posture).
   * - `"list-detail"` shows only primary on compact phones so native stack
   *   navigation can push the detail route, and shows both panes when wide or
   *   half-folded.
   */
  mode: "both" | "list-detail";
  primary: ReactNode;
  secondary: ReactNode;
  /** Width classes for the primary pane in flat `"list-detail"` mode. */
  primaryPaneClassName?: string;
  /** Optional classes applied to the outer container or compact scroll column. */
  className?: string;
};

/**
 * Arranges two panes across phones, tablets, and foldable postures.
 *
 * In half-folded postures (`tabletop` and `book`), a 48 px gap sits across the
 * center crease so touch targets stay clear of the bend on iPhone Duo and
 * Android foldables.
 */
export function AdaptiveSplit({
  mode,
  primary,
  secondary,
  primaryPaneClassName = "w-80 lg:w-96",
  className = "",
}: AdaptiveSplitProps) {
  const { layoutMode } = useAdaptiveLayout();

  if (layoutMode === "compact") {
    if (mode === "list-detail") {
      return <View className={`flex-1 bg-background ${className}`}>{primary}</View>;
    }
    return (
      <ScreenScrollView className={`max-w-2xl justify-center gap-8 ${className}`}>
        <View>{primary}</View>
        <View>{secondary}</View>
      </ScreenScrollView>
    );
  }

  if (layoutMode === "tabletop") {
    // In list-detail mode, put the read-heavy detail on the angled top half
    // and keep the interactive list on the flat bottom half.
    const topPane = mode === "list-detail" ? secondary : primary;
    const bottomPane = mode === "list-detail" ? primary : secondary;

    return (
      <View className={`flex-1 bg-background ${className}`}>
        <View className="flex-1">{topPane}</View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="h-12 items-center justify-center"
        >
          <View className="h-px w-24 rounded-full bg-border" />
        </View>
        <View className="flex-1">{bottomPane}</View>
      </View>
    );
  }

  if (layoutMode === "book") {
    return (
      <View className={`flex-1 flex-row bg-background ${className}`}>
        <View className="flex-1">{primary}</View>
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          className="w-12 items-center justify-center"
        >
          <View className="h-24 w-px rounded-full bg-border" />
        </View>
        <View className="flex-1">{secondary}</View>
      </View>
    );
  }

  // Flat wide screen (tablets, unfolded foldables, landscape large devices, desktop web).
  if (mode === "list-detail") {
    return (
      <View className={`flex-1 flex-row bg-background ${className}`}>
        <View className={`border-r border-border ${primaryPaneClassName}`}>{primary}</View>
        <View className="flex-1">{secondary}</View>
      </View>
    );
  }

  return (
    <View className={`flex-1 flex-row bg-background ${className}`}>
      <View className="flex-1">{primary}</View>
      <View className="flex-1">{secondary}</View>
    </View>
  );
}
