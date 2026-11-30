import { useHinge, type Hinge, type HingeStatus } from "expo-hinge";
import { useAnimatedHinge } from "expo-hinge/reanimated";
import { useWindowDimensions } from "react-native";

export { useAnimatedHinge, useHinge, type Hinge, type HingeStatus };

/** Matches `--breakpoint-md` in `src/global.css` (Android medium window size class). */
export const MEDIUM_BREAKPOINT = 600;

/**
 * Android never reports `status === "closed"`. It reports `"unknown"` while the
 * window is on the outer screen, so an angle below this threshold treats it as closed.
 */
const CLOSED_ANGLE_THRESHOLD = 20;

export type DevicePosture = "flat" | "closed" | "tabletop" | "book";

export type AdaptiveLayoutMode = "compact" | "split" | "book" | "tabletop";

export type WindowSize = {
  readonly width: number;
  readonly height: number;
};

export type AdaptiveLayout = {
  readonly hinge: Hinge | null;
  readonly posture: DevicePosture;
  readonly layoutMode: AdaptiveLayoutMode;
  readonly isFoldable: boolean;
  readonly isHalfFolded: boolean;
  readonly width: number;
  readonly height: number;
};

/**
 * Translates raw `expo-hinge` readings and window geometry into a high-level posture.
 *
 * When a foldable is partially open, portrait inner dimensions (such as iPhone Duo's
 * 669 x 951 pt tabletop canvas) place the hinge horizontally between top and bottom
 * halves, while landscape inner dimensions (951 x 669 pt) place the hinge vertically
 * between left and right halves.
 */
export function resolvePosture(hinge: Hinge | null, { width, height }: WindowSize): DevicePosture {
  if (hinge === null) {
    return "flat";
  }
  if (hinge.status === "closed" || (hinge.status === "unknown" && hinge.angle < CLOSED_ANGLE_THRESHOLD)) {
    return "closed";
  }
  if (hinge.status === "partiallyOpen") {
    return height > width ? "tabletop" : "book";
  }
  return "flat";
}

/** Chooses the active pane arrangement from hinge posture and window width. */
export function resolveAdaptiveLayout(hinge: Hinge | null, size: WindowSize): AdaptiveLayout {
  const posture = resolvePosture(hinge, size);

  let layoutMode: AdaptiveLayoutMode;
  if (posture === "tabletop") {
    layoutMode = "tabletop";
  } else if (posture === "book") {
    layoutMode = "book";
  } else if (size.width >= MEDIUM_BREAKPOINT) {
    layoutMode = "split";
  } else {
    layoutMode = "compact";
  }

  return {
    hinge,
    posture,
    layoutMode,
    isFoldable: hinge !== null,
    isHalfFolded: posture === "tabletop" || posture === "book",
    width: size.width,
    height: size.height,
  };
}

/** Reactive layout mode combining `useHinge()` and `useWindowDimensions()`. */
export function useAdaptiveLayout(): AdaptiveLayout {
  const hinge = useHinge();
  const { width, height } = useWindowDimensions();

  return resolveAdaptiveLayout(hinge, { width, height });
}
