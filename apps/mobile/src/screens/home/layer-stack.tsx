import * as Haptics from "expo-haptics";
import { useThemeColor } from "heroui-native/hooks";
import { Typography } from "heroui-native/text";
import { useEffect, type ReactNode } from "react";
import { Image, View } from "react-native";
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Defs, RadialGradient, Rect, Stop } from "react-native-svg";
import { scheduleOnRN } from "react-native-worklets";

import { useAnimatedHinge, type Hinge } from "@/lib/hinge";

export type StackLayerInfo = {
  readonly id: "nitro" | "effect" | "trpc" | "expo";
  readonly label: string;
  readonly summary: string;
  readonly path: string;
  readonly tileClassName?: string;
};

// Bottom to top. The Expo icon is the top layer.
export const STACK_LAYERS: readonly StackLayerInfo[] = [
  {
    id: "nitro",
    label: "Nitro",
    summary: "Serves the API from a Cloudflare Worker, with an in-memory store for zero-setup local runs.",
    path: "apps/server/routes/api/trpc/[...path].ts",
    tileClassName: "bg-[#121D36]/95",
  },
  {
    id: "effect",
    label: "Effect",
    summary: "Typed services, tracing spans, and tagged errors, independent of the HTTP host.",
    path: "packages/api/src/services.ts",
    tileClassName: "bg-[#1A3170]/95",
  },
  {
    id: "trpc",
    label: "tRPC",
    summary: "End-to-end typed procedures that validate input with shared Zod contracts.",
    path: "packages/api/src/trpc.ts",
    tileClassName: "bg-[#1D54DE]/95",
  },
  {
    id: "expo",
    label: "Expo",
    summary: "Native tabs, Uniwind tokens, HeroUI Native controls, and layouts for every screen and posture.",
    path: "apps/mobile/src/components/adaptive-split.tsx",
  },
];

/** The status of the request the stack animates, as TanStack Query reports it. */
export type StackRequestStatus = "idle" | "pending" | "success" | "error";

const TILT = 58;
const SPIN = 45;
const GAP = 50;
const TOP_INDEX = STACK_LAYERS.length - 1;
const STEP_MS = 190;
const TRAVEL_EASING = Easing.inOut(Easing.cubic);
const FLASH_COLOR = "#3D7BFF";

type StackMotion = {
  /** 0 is the closed icon facing the viewer, 1 is the open stack. */
  readonly open: SharedValue<number>;
  readonly float: SharedValue<number>;
  readonly drag: SharedValue<number>;
  readonly hinge: SharedValue<Hinge | null>;
  /** Where the request is, in layers from the top: 0 is Expo and `TOP_INDEX` is Nitro. */
  readonly travel: SharedValue<number>;
  /** How brightly the request glows, from 0 to 1. */
  readonly charge: SharedValue<number>;
  /** 1 tints the glow as a failure. */
  readonly failure: SharedValue<number>;
};

type LayerStackProps = {
  /** Index into `STACK_LAYERS` to emphasize, or `null` for an even stack. */
  selectedIndex?: number | null;
  requestStatus?: StackRequestStatus;
  /** Changes for every request, so a repeated status still animates. */
  requestKey?: number;
};

function tapLayer() {
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
}

/**
 * The starter's layers as a stack of tilted tiles. It opens from the app icon
 * on mount. Dragging sideways spins it and tapping opens or closes it. A
 * request lights each layer on its way down to Nitro and back up, and folding
 * a hinge tilts and spreads the stack on the UI thread.
 */
export function LayerStack({ selectedIndex = null, requestStatus = "idle", requestKey = 0 }: LayerStackProps) {
  const motion: StackMotion = {
    open: useSharedValue(0),
    float: useSharedValue(0),
    drag: useSharedValue(0),
    hinge: useAnimatedHinge(),
    travel: useSharedValue(0),
    charge: useSharedValue(0),
    failure: useSharedValue(0),
  };
  const { open, float, drag, travel, charge, failure } = motion;
  const accent = useThemeColor("accent");

  useEffect(() => {
    open.set(withDelay(320, withSpring(1, { damping: 18, stiffness: 120 })));
    float.set(withRepeat(withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [open, float]);

  useEffect(() => {
    if (requestStatus === "pending") {
      failure.set(0);
      charge.set(withTiming(1, { duration: 120 }));
      travel.set(0);
      travel.set(withTiming(TOP_INDEX, { duration: TOP_INDEX * STEP_MS, easing: TRAVEL_EASING }));
      return;
    }
    if (requestStatus === "idle") {
      return;
    }

    // Finish the trip down before coming back, however fast the server answered.
    const remaining = (TOP_INDEX - travel.get()) * STEP_MS;
    const ascent = TOP_INDEX * STEP_MS;
    failure.set(withDelay(remaining, withTiming(requestStatus === "error" ? 1 : 0, { duration: 160 })));
    travel.set(
      withSequence(
        withTiming(TOP_INDEX, { duration: remaining, easing: TRAVEL_EASING }),
        withTiming(0, { duration: ascent, easing: TRAVEL_EASING }),
      ),
    );
    charge.set(withDelay(remaining + ascent, withTiming(0, { duration: 420 })));
  }, [requestStatus, requestKey, travel, charge, failure]);

  useAnimatedReaction(
    () => (charge.get() > 0.5 ? Math.round(travel.get()) : -1),
    (layer, previous) => {
      if (layer >= 0 && previous !== null && layer !== previous) {
        scheduleOnRN(tapLayer);
      }
    },
  );

  const pan = usePanGesture({
    activeOffsetX: [-10, 10],
    failOffsetY: [-10, 10],
    onUpdate: (event) => drag.set(event.translationX / 2),
    onFinalize: () => drag.set(withSpring(0)),
  });
  const tap = useTapGesture({
    onActivate: () => {
      open.set(withSpring(open.get() > 0.5 ? 0 : 1));
      scheduleOnRN(Haptics.selectionAsync);
    },
  });
  const gesture = useExclusiveGestures(pan, tap);

  const glowStyle = useAnimatedStyle(() => ({
    opacity: 0.7 + charge.get() * 0.3,
    transform: [{ scale: 1 + charge.get() * 0.12 }],
  }));

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessibilityLabel="The app's layers: Expo, tRPC, Effect, and Nitro"
        className="h-76 items-center justify-center"
      >
        <Animated.View className="absolute size-96" style={glowStyle}>
          <Svg height="100%" width="100%">
            <Defs>
              <RadialGradient id="glow">
                <Stop offset="0" stopColor={accent} stopOpacity={0.32} />
                <Stop offset="0.55" stopColor={accent} stopOpacity={0.09} />
                <Stop offset="1" stopColor={accent} stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect fill="url(#glow)" height="100%" width="100%" />
          </Svg>
        </Animated.View>
        {STACK_LAYERS.map((layer, index) => (
          <Layer
            key={layer.id}
            className={layer.tileClassName ?? ""}
            index={index}
            isDimmed={selectedIndex !== null && selectedIndex !== index}
            isSelected={selectedIndex === index}
            motion={motion}
          >
            {index === TOP_INDEX ? (
              <Image
                source={require("../../../assets/images/icon.png")}
                accessibilityIgnoresInvertColors
                className="size-full"
              />
            ) : (
              <>
                <View className="absolute inset-x-4 top-3 h-px bg-white/15" />
                <Typography className="absolute right-6 bottom-3 text-white" weight="semibold">
                  {layer.label}
                </Typography>
              </>
            )}
          </Layer>
        ))}
      </View>
    </GestureDetector>
  );
}

type LayerProps = {
  className?: string;
  index: number;
  isSelected: boolean;
  isDimmed: boolean;
  motion: StackMotion;
  children: ReactNode;
};

function Layer({ className = "", index, isSelected, isDimmed, motion, children }: LayerProps) {
  const { open, float, drag, hinge, travel, charge, failure } = motion;
  const focus = useSharedValue(0);
  const dim = useSharedValue(0);
  const danger = useThemeColor("danger");
  const depth = TOP_INDEX - index;

  useEffect(() => {
    focus.set(withSpring(isSelected ? 1 : 0, { damping: 16, stiffness: 180 }));
    dim.set(withTiming(isDimmed ? 1 : 0, { duration: 180 }));
  }, [isSelected, isDimmed, focus, dim]);

  const tileStyle = useAnimatedStyle(() => {
    const currentHinge = hinge.get();
    // Bends from 0 with the device flat (180°) to 1 at a right angle (90°).
    // A closed hinge, or an Android window off the fold, reports no bend.
    const bend =
      currentHinge?.status === "partiallyOpen" || currentHinge?.status === "fullyOpen"
        ? Math.max(0, Math.min(1, (180 - currentHinge.angle) / 90))
        : 0;
    const lit = charge.get() * Math.max(0, 1 - Math.abs(travel.get() - depth));
    const gap = (GAP + float.get() * 7 + charge.get() * 14) * open.get();
    const tilt = (TILT - bend * 14) * open.get();
    const spin = (SPIN - bend * 16) * open.get() + drag.get();

    return {
      opacity: 1 - dim.get() * 0.34,
      transform: [
        { translateY: (TOP_INDEX / 2 - index) * gap - focus.get() * 10 - lit * 12 },
        { scale: (1 - bend * 0.2) * (1 + focus.get() * 0.05 + lit * 0.04) },
        { rotateX: `${tilt}deg` },
        { rotateZ: `${spin}deg` },
      ],
    };
  });

  const flashStyle = useAnimatedStyle(() => ({
    opacity: charge.get() * Math.max(0, 1 - Math.abs(travel.get() - depth)) * 0.75,
    backgroundColor: interpolateColor(failure.get(), [0, 1], [FLASH_COLOR, danger]),
  }));

  const borderClass = isSelected ? "border-white/60" : "border-white/20";

  return (
    <Animated.View
      className={`absolute size-42 overflow-hidden rounded-[38px] border ${borderClass} ${className}`}
      style={tileStyle}
    >
      <Animated.View pointerEvents="none" className="absolute inset-0" style={flashStyle} />
      {children}
    </Animated.View>
  );
}
