import { useThemeColor } from "heroui-native/hooks";
import type { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle } from "react-native-svg";

type ProgressRingProps = {
  /** Fraction between 0 and 1. */
  progress: number;
  size: number;
  strokeWidth: number;
  tone?: "accent" | "success";
  children?: ReactNode;
};

/** Circular progress track drawn with theme tokens. */
export function ProgressRing({ progress, size, strokeWidth, tone = "accent", children }: ProgressRingProps) {
  const [accent, success, track] = useThemeColor(["accent", "success", "surface-secondary"]);
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - clamped);
  const strokeColor = tone === "success" ? success : accent;

  return (
    <View className="items-center justify-center" style={{ width: size, height: size }}>
      <Svg height={size} width={size} style={{ transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} fill="none" r={radius} stroke={track} strokeWidth={strokeWidth} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          fill="none"
          r={radius}
          stroke={strokeColor}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
        />
      </Svg>
      {children !== undefined && <View className="absolute inset-0 items-center justify-center">{children}</View>}
    </View>
  );
}
