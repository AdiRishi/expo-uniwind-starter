import { NativeTabs } from "expo-router/native-tabs";
import { useThemeColor } from "heroui-native/hooks";

export default function TabsLayout() {
  const [background, accent] = useThemeColor(["background", "accent"]);

  return (
    <NativeTabs backgroundColor={background} sidebarAdaptable tintColor={accent}>
      <NativeTabs.Trigger name="index">
        <NativeTabs.Trigger.Label>Home</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="house.fill" md="home" />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tasks">
        <NativeTabs.Trigger.Label>Tasks</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon sf="checklist" md="checklist" />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
