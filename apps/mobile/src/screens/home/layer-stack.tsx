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

// Bottom to top. The app's icon is the top layer.
const LAYERS = [
  { label: "Nitro", className: "bg-blue-800/85" },
  { label: "Effect", className: "bg-blue-700/85" },
  { label: "tRPC", className: "bg-blue-600/90" },
];

const TILT = 58;
const SPIN = 45;
const GAP = 54;

/**
 * The starter's layers as a stack of tiles. It opens from the app icon when
 * the screen mounts. Dragging sideways turns it, and a tap closes or opens it.
 */
export function LayerStack() {
  // 0 is the closed icon facing the viewer, 1 is the open stack.
  const open = useSharedValue(0);
  const float = useSharedValue(0);
  const drag = useSharedValue(0);
  const accent = useThemeColor("accent");

  useEffect(() => {
    open.set(withDelay(400, withSpring(1)));
    float.set(withRepeat(withTiming(1, { duration: 2600, easing: Easing.inOut(Easing.sin) }), -1, true));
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
        className="h-80 items-center justify-center"
      >
        <Svg height={480} width={480} style={{ position: "absolute" }}>
          <Defs>
            <RadialGradient id="glow">
              <Stop offset="0" stopColor={accent} stopOpacity={0.35} />
              <Stop offset="1" stopColor={accent} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Rect fill="url(#glow)" height="100%" width="100%" />
        </Svg>
        {LAYERS.map((layer, index) => (
          <Layer key={layer.label} className={layer.className} index={index} open={open} float={float} drag={drag}>
            <Typography className="absolute right-6 bottom-3 text-white" weight="semibold">
              {layer.label}
            </Typography>
          </Layer>
        ))}
        <Layer index={LAYERS.length} open={open} float={float} drag={drag}>
          <Image
            source={require("../../../assets/images/icon.png")}
            accessibilityIgnoresInvertColors
            className="size-full"
          />
        </Layer>
      </View>
    </GestureDetector>
  );
}

type LayerProps = {
  className?: string;
  index: number;
  open: SharedValue<number>;
  float: SharedValue<number>;
  drag: SharedValue<number>;
  children: ReactNode;
};

function Layer({ className = "", index, open, float, drag, children }: LayerProps) {
  const style = useAnimatedStyle(() => {
    const gap = (GAP + float.get() * 8) * open.get();

    return {
      transform: [
        { translateY: (LAYERS.length / 2 - index) * gap },
        { rotateX: `${TILT * open.get()}deg` },
        { rotateZ: `${SPIN * open.get() + drag.get()}deg` },
      ],
    };
  });

  return (
    <Animated.View
      className={`absolute size-44 overflow-hidden rounded-[40px] border border-white/15 ${className}`}
      style={style}
    >
      {children}
    </Animated.View>
  );
}
