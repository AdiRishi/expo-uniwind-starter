import { Typography } from "heroui-native/text";
import { View } from "react-native";

import { ScreenScrollView } from "@/components/screen-scroll-view";

import { LayerStack } from "./layer-stack";

export function HomeScreen() {
  return (
    // Android draws this screen under the status bar, because it has no header.
    <ScreenScrollView className="max-w-4xl justify-center gap-8 md:flex-row md:items-center android:pt-safe">
      <View className="md:flex-1">
        <LayerStack />
      </View>

      <View className="gap-3 md:flex-1">
        <Typography.Heading className="text-5xl font-bold">{"Your app\nstarts here."}</Typography.Heading>
        <Typography className="text-lg">
          Expo on top. tRPC, Effect, and Nitro underneath, already wired together.
        </Typography>
        <Typography color="muted">
          Edit <Typography type="code">src/screens/home/home-screen.tsx</Typography> to make this screen yours. The
          Tasks tab shows the layers at work.
        </Typography>
      </View>
    </ScreenScrollView>
  );
}
