import { revalidateLogic, useForm } from "@tanstack/react-form";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { Alert } from "heroui-native/alert";
import { Button } from "heroui-native/button";
import { FieldError } from "heroui-native/field-error";
import { Input } from "heroui-native/input";
import { Typography } from "heroui-native/text";
import { TextField } from "heroui-native/text-field";
import { View } from "react-native";

import { createTaskSchema, type CreateTaskInput } from "@repo/contracts";

import { useTRPC } from "@/lib/trpc";
import { getTrpcErrorMessage } from "@/lib/trpc-error";

type NewTaskFormProps = {
  autoFocus?: boolean;
  /** Called after the server creates the task. */
  onCreated?: () => void;
};

/** The new-task form, shown in a sheet on phones and beside the list on wider windows. */
export function NewTaskForm({ autoFocus = false, onCreated }: NewTaskFormProps) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const createTask = useMutation(
    trpc.tasks.create.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries(trpc.tasks.list.queryFilter()),
    }),
  );

  const defaultValues: CreateTaskInput = { title: "" };
  const form = useForm({
    defaultValues,
    // Validate on submit, then again on every change until the field is valid.
    validationLogic: revalidateLogic(),
    validators: { onDynamic: createTaskSchema },
    onSubmit: ({ value, formApi }) =>
      createTask.mutate(value, {
        onSuccess: () => {
          void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          formApi.reset();
          onCreated?.();
        },
      }),
  });

  return (
    <View className="gap-4">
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
            <Input
              accessibilityLabel="Title"
              autoFocus={autoFocus}
              placeholder="What needs to be done?"
              returnKeyType="done"
              submitBehavior="submit"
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
