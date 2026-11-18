import { Typography } from "heroui-native/text";
import { Image, View } from "react-native";

import { ScreenScrollView } from "@/components/screen-scroll-view";

export function HomeScreen() {
  return (
    // Android draws this screen under the status bar, because it has no header.
    <ScreenScrollView className="max-w-xl justify-center gap-8 android:pt-safe">
      <Image
        source={require("../../../assets/images/icon.png")}
        accessibilityIgnoresInvertColors
        className="size-20 rounded-3xl"
      />

      <View className="gap-3">
        <Typography.Heading className="text-5xl font-bold md:text-6xl">{"Your app\nstarts here."}</Typography.Heading>
        <Typography color="muted" className="text-lg">
          Edit <Typography type="code">src/screens/home/home-screen.tsx</Typography> and save. This screen updates in
          place.
        </Typography>
      </View>

      <Typography color="muted">
        The Tasks tab is a working example of a list, a form, and calls to the API. Delete it when you have what you
        need. The README lists its files.
      </Typography>
    </ScreenScrollView>
  );
}
