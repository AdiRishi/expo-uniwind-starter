import * as Haptics from "expo-haptics";
import { useThemeColor } from "heroui-native/hooks";
import { Typography } from "heroui-native/text";
import { useEffect, type ReactNode } from "react";
import { Image, View } from "react-native";
import { GestureDetector, useExclusiveGestures, usePanGesture, useTapGesture } from "react-native-gesture-handler";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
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
    summary: "Hosts the API on Cloudflare Workers with an in-memory store for zero-setup local runs.",
    path: "apps/server/routes/api/trpc/[...path].ts",
    tileClassName: "bg-[#121D36]/95",
  },
  {
    id: "effect",
    label: "Effect",
    summary: "Typed services, tracing spans, and tagged domain errors isolated from the HTTP host.",
    path: "packages/api/src/features/tasks/service.ts",
    tileClassName: "bg-[#1A3170]/95",
  },
  {
    id: "trpc",
    label: "tRPC",
    summary: "End-to-end typed queries and mutations validated with shared Zod contracts.",
    path: "packages/api/src/features/tasks/procedures.ts",
    tileClassName: "bg-[#1D54DE]/95",
  },
  {
    id: "expo",
    label: "Expo",
    summary: "Native tabs, Uniwind tokens, HeroUI Native controls, and foldable posture layouts.",
    path: "apps/mobile/src/components/adaptive-split.tsx",
  },
];

const TILT = 58;
const SPIN = 45;
const GAP = 50;
const TOP_INDEX = STACK_LAYERS.length - 1;

type LayerStackProps = {
  /** Index into `STACK_LAYERS` to emphasize, or `null` for an even stack. */
  selectedIndex?: number | null;
};

/**
 * The starter's layers as a stack of tilted tiles. It opens from the app icon
 * on mount. Dragging sideways spins it, tapping opens or closes it, and folding
 * a hinge tilts and spreads the stack on the UI thread.
 */
export function LayerStack({ selectedIndex = null }: LayerStackProps) {
  // 0 is the closed icon facing the viewer, 1 is the open stack.
  const open = useSharedValue(0);
  const float = useSharedValue(0);
  const drag = useSharedValue(0);
  const hinge = useAnimatedHinge();
  const accent = useThemeColor("accent");

  useEffect(() => {
    open.set(withDelay(320, withSpring(1, { damping: 18, stiffness: 120 })));
    float.set(withRepeat(withTiming(1, { duration: 2800, easing: Easing.inOut(Easing.sin) }), -1, true));
  }, [open, float]);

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

  return (
    <GestureDetector gesture={gesture}>
      <View
        accessibilityLabel="The app's layers: Expo, tRPC, Effect, and Nitro"
        className="h-76 items-center justify-center"
      >
        <Svg height={440} width={440} style={{ position: "absolute" }}>
          <Defs>
            <RadialGradient id="glow">
              <Stop offset="0" stopColor={accent} stopOpacity={0.28} />
              <Stop offset="0.55" stopColor={accent} stopOpacity={0.08} />
              <Stop offset="1" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect fill="url(#glow)" height="100%" width="100%" />
        </Svg>
        {STACK_LAYERS.map((layer, index) => {
          const isSelected = selectedIndex === index;
          const isDimmed = selectedIndex !== null && selectedIndex !== index;

          return (
            <Layer
              key={layer.id}
              className={layer.tileClassName ?? ""}
              drag={drag}
              float={float}
              hinge={hinge}
              index={index}
              isDimmed={isDimmed}
              isSelected={isSelected}
              open={open}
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
          );
        })}
      </View>
    </GestureDetector>
  );
}

type LayerProps = {
  className?: string;
  index: number;
  isSelected: boolean;
  isDimmed: boolean;
  open: SharedValue<number>;
  float: SharedValue<number>;
  drag: SharedValue<number>;
  hinge: SharedValue<Hinge | null>;
  children: ReactNode;
};

function Layer({ className = "", index, isSelected, isDimmed, open, float, drag, hinge, children }: LayerProps) {
  const focus = useSharedValue(0);
  const dim = useSharedValue(0);

  useEffect(() => {
    focus.set(withSpring(isSelected ? 1 : 0, { damping: 16, stiffness: 180 }));
    dim.set(withTiming(isDimmed ? 1 : 0, { duration: 180 }));
  }, [isSelected, isDimmed, focus, dim]);

  const style = useAnimatedStyle(() => {
    const currentHinge = hinge.get();
    // Map physical folding from 180° (flat) down to 90° (half-folded) into [0, 1].
    const bend = currentHinge ? Math.max(0, Math.min(1, (180 - currentHinge.angle) / 90)) : 0;
    const gap = (GAP + float.get() * 7 + bend * 10) * open.get();
    const tilt = (TILT - bend * 12) * open.get();
    const spin = (SPIN - bend * 16) * open.get() + drag.get();

    return {
      opacity: 1 - dim.get() * 0.34,
      transform: [
        { translateY: (TOP_INDEX / 2 - index) * gap - focus.get() * 10 },
        { scale: 1 + focus.get() * 0.05 },
        { rotateX: `${tilt}deg` },
        { rotateZ: `${spin}deg` },
      ],
    };
  });

  const borderClass = isSelected ? "border-white/60" : "border-white/20";

  return (
    <Animated.View
      className={`absolute size-42 overflow-hidden rounded-[38px] border ${borderClass} ${className}`}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
