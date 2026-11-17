import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { Alert } from "heroui-native/alert";
import { Button } from "heroui-native/button";
import { FieldError } from "heroui-native/field-error";
import { Input } from "heroui-native/input";
import { Label } from "heroui-native/label";
import { Typography } from "heroui-native/text";
import { TextField } from "heroui-native/text-field";
import { View } from "react-native";

import { createTaskSchema } from "@repo/contracts";

import { useTRPC } from "@/lib/trpc";
import { getTrpcErrorMessage } from "@/lib/trpc-error";

export function NewTaskScreen() {
  const trpc = useTRPC();
  const router = useRouter();
  const queryClient = useQueryClient();
  const createTask = useMutation(
    trpc.tasks.create.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(trpc.tasks.list.queryFilter()),
    }),
  );

  const form = useForm({
    defaultValues: { title: "" },
    // Validate on submit, then again on every change until the field is valid.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: createTaskSchema },
    onSubmit: ({ value }) => createTask.mutate(value, { onSuccess: () => router.back() }),
  });

  return (
    <View className="gap-4 px-4 pt-6 pb-safe-offset-4">
      <Typography type="h3">New task</Typography>

      {createTask.isError && (
        <Alert status="danger">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Title>
              {getTrpcErrorMessage(createTask.error, "Couldn't add the task. Check that the API server is running.")}
            </Alert.Title>
          </Alert.Content>
        </Alert>
      )}

      <form.Field name="title">
        {(field) => (
          <TextField isInvalid={field.state.meta.errors.length > 0}>
            <Label>Title</Label>
            <Input
              autoFocus
              placeholder="What needs to be done?"
              returnKeyType="done"
              value={field.state.value}
              onBlur={field.handleBlur}
              onChangeText={field.handleChange}
              onSubmitEditing={() => void form.handleSubmit()}
            />
            <FieldError>{field.state.meta.errors[0]?.message}</FieldError>
          </TextField>
        )}
      </form.Field>

      <Button isDisabled={createTask.isPending} onPress={() => void form.handleSubmit()}>
        {/* On Android the label is measured a fraction too narrow after the sheet
            resizes, and its last word wraps out of view. */}
        <Button.Label numberOfLines={1}>{createTask.isPending ? "Adding…" : "Add task"}</Button.Label>
      </Button>
    </View>
  );
}
