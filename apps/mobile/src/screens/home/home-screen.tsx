import { Card } from "heroui-native/card";
import { Typography } from "heroui-native/text";
import { View } from "react-native";

import { ScreenScrollView } from "@/components/screen-scroll-view";

const FEATURES = [
  {
    title: "Expo Router",
    description: "Native tabs, native stack headers, and form sheets that move into the iPhone Duo rail.",
  },
  {
    title: "Uniwind",
    description: "Tailwind class names on React Native components, with md and lg breakpoints at 600 and 840.",
  },
  {
    title: "HeroUI Native",
    description: "Themed buttons, fields, and cards that read their colors from global.css.",
  },
  {
    title: "tRPC",
    description: "Typed calls to the API through TanStack Query, with types inferred from the server's router.",
  },
];

export function HomeScreen() {
  return (
    <ScreenScrollView className="max-w-5xl">
      <Card variant="secondary">
        <Card.Body className="gap-1">
          <Typography type="h4" className="md:hidden">
            Compact window
          </Typography>
          <Typography type="h4" className="hidden md:flex lg:hidden">
            Medium window
          </Typography>
          <Typography type="h4" className="hidden lg:flex">
            Expanded window
          </Typography>
          <Card.Description>
            The cards below use one column below 600 points, two from 600, and four from 840. Rotate the device, unfold
            it, or resize the window to see them change.
          </Card.Description>
        </Card.Body>
      </Card>

      <View className="-m-2 flex-row flex-wrap">
        {FEATURES.map((feature) => (
          <View key={feature.title} className="w-full p-2 md:w-1/2 lg:w-1/4">
            <Card className="flex-1">
              <Card.Body className="gap-1">
                <Card.Title>{feature.title}</Card.Title>
                <Card.Description>{feature.description}</Card.Description>
              </Card.Body>
            </Card>
          </View>
        ))}
      </View>
    </ScreenScrollView>
  );
}
