import { useMutation } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Button } from "heroui-native/button";
import { Chip } from "heroui-native/chip";
import { Surface } from "heroui-native/surface";
import { Typography } from "heroui-native/text";
import { useState } from "react";
import { View } from "react-native";

import { AdaptiveSplit } from "@/components/adaptive-split";
import { SCREEN_WITHOUT_HEADER, ScreenEdgesContext } from "@/components/screen-padding";
import { ScreenScrollView } from "@/components/screen-scroll-view";
import { useAdaptiveLayout } from "@/lib/hinge";
import { useTRPCClient } from "@/lib/trpc";

import { LayerStack, STACK_LAYERS } from "./layer-stack";

/**
 * Pings the API and times the round trip. It is a mutation rather than a query
 * because every press is a new request, with its own pending and settled
 * states for the stack to animate.
 */
function usePing() {
  const trpcClient = useTRPCClient();

  return useMutation({
    mutationFn: async () => {
      const startedAt = performance.now();
      const { servedAt } = await trpcClient.system.ping.query();
      return { servedAt: new Date(servedAt), roundTripMs: Math.round(performance.now() - startedAt) };
    },
    onError: () => void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error),
  });
}

export function HomeScreen() {
  const ping = usePing();
  const layout = useAdaptiveLayout();
  // The flat lower half in tabletop posture fits only a shorter column.
  const isTabletop = layout === "tabletop";
  const [selectedLayerIndex, setSelectedLayerIndex] = useState<number | null>(null);

  const activeLayer = selectedLayerIndex === null ? null : (STACK_LAYERS[selectedLayerIndex] ?? null);

  const selectLayer = (index: number) => {
    void Haptics.selectionAsync();
    setSelectedLayerIndex((current) => (current === index ? null : index));
  };

  const stage = (
    <View className="flex-1 items-center justify-center">
      <LayerStack requestKey={ping.submittedAt} requestStatus={ping.status} selectedIndex={selectedLayerIndex} />
    </View>
  );

  const details = (
    <View className="gap-5">
      <View className="gap-3">
        <Typography.Heading className={`font-bold tracking-tight ${isTabletop ? "text-3xl" : "text-4xl md:text-5xl"}`}>
          {"Your app\nstarts here."}
        </Typography.Heading>
        {!isTabletop && (
          <Typography className="text-lg" color="muted">
            Expo on top. tRPC, Effect, and Nitro underneath, already wired together.
          </Typography>
        )}
      </View>

      <View className="gap-3">
        <View className="flex-row flex-wrap gap-2">
          {STACK_LAYERS.map((layer, index) => ({ layer, index }))
            .reverse()
            .map(({ layer, index }) => {
              const isSelected = selectedLayerIndex === index;

              return (
                <Chip
                  key={layer.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  size="lg"
                  variant={isSelected ? "primary" : "secondary"}
                  onPress={() => selectLayer(index)}
                >
                  <Chip.Label>{layer.label}</Chip.Label>
                </Chip>
              );
            })}
        </View>

        <Surface>
          {activeLayer ? (
            <View className="gap-1.5">
              <Typography type="body-sm">{activeLayer.summary}</Typography>
              <Typography color="muted" type="code">
                {activeLayer.path}
              </Typography>
            </View>
          ) : (
            <Typography color="muted" type="body-sm">
              Tap a layer to see what it owns, or drag the stack to turn it. Edit{" "}
              <Typography type="code">src/screens/home/home-screen.tsx</Typography> to make this screen yours.
            </Typography>
          )}
        </Surface>
      </View>

      <View className="flex-row flex-wrap items-center gap-x-4 gap-y-2">
        <Button isDisabled={ping.isPending} onPress={() => ping.mutate()}>
          Send a request
        </Button>
        <PingResult ping={ping} />
      </View>
    </View>
  );

  return (
    // Home is a tab without a Stack header, so its content starts at the top of the window.
    <ScreenEdgesContext value={SCREEN_WITHOUT_HEADER}>
      {layout === "stacked" ? (
        // A phone scrolls both panes as one column, which `AdaptiveSplit` does not do.
        <ScreenScrollView contentClassName="max-w-lg justify-center">
          {stage}
          {details}
        </ScreenScrollView>
      ) : (
        <AdaptiveSplit
          primary={<ScreenScrollView contentClassName="max-w-lg justify-center">{stage}</ScreenScrollView>}
          secondary={
            <ScreenScrollView contentClassName={isTabletop ? "max-w-lg" : "max-w-lg justify-center"}>
              {details}
            </ScreenScrollView>
          }
        />
      )}
    </ScreenEdgesContext>
  );
}

type PingResultProps = {
  ping: ReturnType<typeof usePing>;
};

function PingResult({ ping }: PingResultProps) {
  if (ping.status === "error") {
    return (
      <Typography className="text-danger" type="body-sm">
        Couldn't reach the API. Check that the server is running.
      </Typography>
    );
  }

  if (ping.status === "success") {
    return (
      <View>
        <Typography className="tabular-nums" type="body-sm" weight="medium">
          {ping.data.roundTripMs} ms round trip
        </Typography>
        <Typography className="tabular-nums" color="muted" type="body-sm">
          Server time {ping.data.servedAt.toLocaleTimeString()}
        </Typography>
      </View>
    );
  }

  return (
    <Typography className="flex-1" color="muted" type="body-sm">
      {ping.status === "pending" ? "Sending…" : "Watch it travel down the stack and back."}
    </Typography>
  );
}
