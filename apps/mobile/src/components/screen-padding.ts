import { createContext, use } from "react";

/**
 * The window edges a screen's content touches. `top` means the content starts
 * at the top of the window with no header above it.
 */
export type ScreenEdges = {
  readonly top: boolean;
  readonly left: boolean;
  readonly right: boolean;
};

/** A screen under a Stack header, or a sheet. The default. */
export const SCREEN_UNDER_HEADER: ScreenEdges = { top: false, left: true, right: true };

/** A screen with no header above it, such as a tab without a Stack. */
export const SCREEN_WITHOUT_HEADER: ScreenEdges = { top: true, left: true, right: true };

/**
 * A screen without a header provides `SCREEN_WITHOUT_HEADER`. `AdaptiveSplit`
 * narrows the edges for each of its panes.
 */
export const ScreenEdgesContext = createContext<ScreenEdges>(SCREEN_UNDER_HEADER);

/**
 * Padding for the content of a screen's scroll view or list. It pads the
 * horizontal safe areas, such as the iPhone Duo side rail, on the edges the
 * content touches.
 *
 * iOS insets the status bar, header, and tab bar through the scroll view's
 * `contentInsetAdjustmentBehavior`. Android insets only for a Stack header and
 * native tabs, so the status bar is padded here when the content touches the
 * top of the window.
 */
export function useScreenPaddingClassName(): string {
  const edges = use(ScreenEdgesContext);
  const padsStatusBar = process.env.EXPO_OS === "android" && edges.top;

  return [
    padsStatusBar ? "pt-safe-offset-6" : "pt-6",
    "pb-6",
    edges.left ? "pl-safe-offset-4" : "pl-4",
    edges.right ? "pr-safe-offset-4" : "pr-4",
  ].join(" ");
}
