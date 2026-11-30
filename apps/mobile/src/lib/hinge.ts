import { addHingeListener, getHinge, type HingeStatus } from "expo-hinge";
import { useSyncExternalStore } from "react";
import { useWindowDimensions } from "react-native";

export { useAnimatedHinge } from "expo-hinge/reanimated";
export type { Hinge, HingeStatus } from "expo-hinge";

/** Matches `--breakpoint-md` in `src/global.css` (Android medium window size class). */
export const MEDIUM_BREAKPOINT = 600;

/**
 * How a screen arranges its two panes:
 *
 * - `stacked`: one column, for phones and closed foldables.
 * - `side-by-side`: two columns, for tablets and open foldables, including book
 *   posture, where the hinge runs between the columns.
 * - `tabletop`: a top and a bottom half, for a foldable that is half open with
 *   its hinge running across the window.
 */
export type AdaptiveLayout = "stacked" | "side-by-side" | "tabletop";

export type WindowSize = {
  readonly width: number;
  readonly height: number;
};

/**
 * Chooses a layout from the hinge status and the window size.
 *
 * `expo-hinge` does not report which way the hinge runs, so a window taller
 * than wide stands in for a hinge across it. That holds on iPhone Duo and
 * Pixel Fold, but a device whose inner screen is taller than wide, such as
 * Galaxy Z Fold, reads its book posture as tabletop.
 */
export function resolveAdaptiveLayout(status: HingeStatus | null, { width, height }: WindowSize): AdaptiveLayout {
  if (status === "partiallyOpen" && height > width) {
    return "tabletop";
  }
  return width >= MEDIUM_BREAKPOINT ? "side-by-side" : "stacked";
}

function subscribeToHinge(onChange: () => void) {
  const subscription = addHingeListener(onChange);
  return () => subscription.remove();
}

const getHingeStatus = () => getHinge()?.status ?? null;

/**
 * The layout for the current window. It re-renders when the hinge status
 * changes, not on every angle update while the device folds.
 */
export function useAdaptiveLayout(): AdaptiveLayout {
  const status = useSyncExternalStore(subscribeToHinge, getHingeStatus);
  const size = useWindowDimensions();

  return resolveAdaptiveLayout(status, size);
}
