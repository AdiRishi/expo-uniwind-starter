import { SymbolView } from "expo-symbols";
import { Button } from "heroui-native/button";
import { useThemeColor } from "heroui-native/hooks";
import { Typography } from "heroui-native/text";
import { View } from "react-native";

type ErrorScreenProps = {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
};

export function ErrorScreen({ title, message, actionLabel, onAction }: ErrorScreenProps) {
  const danger = useThemeColor("danger");

  return (
    <View className="flex-1 items-center justify-center gap-6 bg-background p-safe-offset-6">
      <View className="size-20 items-center justify-center rounded-full bg-danger/10">
        <SymbolView
          name={{ ios: "exclamationmark.triangle", android: "warning", web: "warning" }}
          size={36}
          tintColor={danger}
        />
      </View>
      <View className="max-w-sm items-center gap-2">
        <Typography type="h3" align="center">
          {title}
        </Typography>
        <Typography color="muted" align="center">
          {message}
        </Typography>
      </View>
      <Button className="w-full max-w-sm" onPress={onAction}>
        {actionLabel}
      </Button>
    </View>
  );
}
