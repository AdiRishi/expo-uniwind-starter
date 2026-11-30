import { HeaderHeightContext } from "expo-router/react-navigation";
import { createContext, use } from "react";

/** The window edges a screen's content touches. */
export type ScreenEdges = {
  readonly top: boolean;
  readonly left: boolean;
  readonly right: boolean;
};

/** `AdaptiveSplit` narrows the edges for each pane. A full screen touches all of them. */
export const ScreenEdgesContext = createContext<ScreenEdges>({ top: true, left: true, right: true });

/**
 * Padding for the content of a screen's scroll view or list. It pads the
 * horizontal safe areas, such as the iPhone Duo side rail, on the edges the
 * content touches.
 *
 * iOS insets the status bar, header, and tab bar through the scroll view's
 * `contentInsetAdjustmentBehavior`. Android insets only for a visible Stack
 * header and native tabs, so the status bar is padded here when no header
 * sits above the screen.
 */
export function useScreenPaddingClassName(): string {
  const edges = use(ScreenEdgesContext);
  const hasHeader = (use(HeaderHeightContext) ?? 0) > 0;
  const padsStatusBar = process.env.EXPO_OS === "android" && edges.top && !hasHeader;

  return [
    padsStatusBar ? "pt-safe-offset-6" : "pt-6",
    "pb-6",
    edges.left ? "pl-safe-offset-4" : "pl-4",
    edges.right ? "pr-safe-offset-4" : "pr-4",
  ].join(" ");
}
