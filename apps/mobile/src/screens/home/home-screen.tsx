import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { Button } from "heroui-native/button";
import { Typography } from "heroui-native/text";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { useAdaptiveLayout, type DevicePosture } from "@/lib/hinge";

import { LayerStack, STACK_LAYERS } from "./layer-stack";

const POSTURE_LABELS: Record<DevicePosture, string> = {
  flat: "Unfolded",
  closed: "Closed",
  tabletop: "Tabletop",
  book: "Book",
};

export function HomeScreen() {
  const router = useRouter();
  const { hinge, posture, layoutMode, isFoldable } = useAdaptiveLayout();
  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number | null>(null);

  const activeLayer = selectedLayerIndex === null ? null : (STACK_LAYERS[selectedLayerIndex] ?? null);
  const isSideBySide = layoutMode === "split" || layoutMode === "book";

  const selectLayer = (index: number) => {
    void Haptics.selectionAsync();
    setSelectedLayerIndex((current) => (current === index ? null : index));
  };

  const stage = (
    <View className="flex-1 items-center justify-center gap-3 py-4 px-safe-offset-4">
      <LayerStack selectedIndex={selectedLayerIndex} />
      {isFoldable && hinge !== null && (
        <View
          accessibilityLabel={`Posture ${POSTURE_LABELS[posture]} at ${Math.round(hinge.angle)} degrees`}
          className="flex-row items-center gap-2 rounded-full border border-border bg-surface px-3.5 py-1.5"
        >
          <View className="size-2 rounded-full bg-accent" />
          <Typography type="body-sm" weight="medium">
            {POSTURE_LABELS[posture]}
          </Typography>
          <Typography color="muted" type="body-sm" className="tabular-nums">
            {Math.round(hinge.angle)}°
          </Typography>
        </View>
      )}
    </View>
  );

  const detailsContent = (
    <View className="max-w-lg gap-5">
      <View className="gap-3">
        <Typography.Heading className="text-4xl font-bold tracking-tight md:text-5xl">
          {"Your app\nstarts here."}
        </Typography.Heading>
        <Typography className="text-lg" color="muted">
          Expo on top. tRPC, Effect, and Nitro underneath, already wired together.
        </Typography>
      </View>

      <View className="gap-3">
        <View className="flex-row flex-wrap gap-2">
          {STACK_LAYERS.slice()
            .reverse()
            .map((layer) => {
              const index = STACK_LAYERS.findIndex((item) => item.id === layer.id);
              const isSelected = selectedLayerIndex === index;

              return (
                <Pressable
                  key={layer.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  className={`rounded-full border px-3.5 py-2 ${
                    isSelected ? "border-accent bg-accent" : "border-border bg-surface"
                  }`}
                  onPress={() => selectLayer(index)}
                >
                  <Typography
                    className={isSelected ? "text-accent-foreground" : "text-foreground"}
                    type="body-sm"
                    weight="medium"
                  >
                    {layer.label}
                  </Typography>
                </Pressable>
              );
            })}
        </View>

        <View className="rounded-2xl border border-border bg-surface p-4">
          {activeLayer ? (
            <View className="gap-1.5">
              <Typography type="body-sm">{activeLayer.summary}</Typography>
              <Typography color="muted" type="code">
                {activeLayer.path}
              </Typography>
            </View>
          ) : (
            <Typography color="muted" type="body-sm">
              Tap a layer above to inspect what it owns, or drag the stack to turn it. Edit{" "}
              <Typography type="code">src/screens/home/home-screen.tsx</Typography> to make this screen yours.
            </Typography>
          )}
        </View>
      </View>

      <View className="flex-row items-center gap-3">
        <Button onPress={() => router.push("/tasks")}>Open Tasks</Button>
      </View>
    </View>
  );

  const details =
    layoutMode === "compact" ? (
      detailsContent
    ) : (
      <ScreenScrollView className="justify-center" safeHorizontalEdges={isSideBySide ? "right" : "both"}>
        {detailsContent}
      </ScreenScrollView>
    );

  return (
    // Android draws this screen under the status bar because Home has no Stack header.
    <AdaptiveSplit className="android:pt-safe" mode="both" primary={stage} secondary={details} />
  );
}
