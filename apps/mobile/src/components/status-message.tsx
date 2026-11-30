import { Typography } from "heroui-native/text";
import type { ReactNode } from "react";
import { View } from "react-native";

type StatusMessageProps = {
  title?: string;
  message: string;
  /** Actions shown under the message, such as a retry button. */
  children?: ReactNode;
};

/** A centered message for an empty, failed, or missing state. */
export function StatusMessage({ title, message, children }: StatusMessageProps) {
  return (
    <View className="items-center gap-4">
      <View className="max-w-sm items-center gap-1">
        {title !== undefined && (
          <Typography align="center" type="h4">
            {title}
          </Typography>
        )}
        <Typography align="center" color="muted">
          {message}
        </Typography>
      </View>
      {children}
    </View>
  );
}
