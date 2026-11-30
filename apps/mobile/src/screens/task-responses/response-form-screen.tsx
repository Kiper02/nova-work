import { submitTaskResponseSchema } from '@shared/schemas/task-response.js';
import type * as React from 'react';
import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { z } from 'zod';
import {
  responseFormOptions,
  useSubmitResponse,
  useUpdateResponse,
  useWithdrawResponse,
} from '../../features/task-responses/api/use-task-responses.js';
import { useTask } from '../../features/tasks/api/use-tasks.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { Card, Field, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

type ResponseFormValues = z.input<typeof submitTaskResponseSchema>;

export interface ResponseFormScreenProps {
  readonly taskId: string;
  readonly onBack: () => void;
  readonly onSaved: () => void;
  readonly responseId?: string;
  readonly initialValues?: Partial<ResponseFormValues>;
}

const DEFAULT_VALUES: ResponseFormValues = {
  proposedPriceMinor: 0,
  proposedCompletionAt: '',
  message: '',
};

export function ResponseFormScreen({
  taskId,
  onBack,
  onSaved,
  responseId,
  initialValues,
}: ResponseFormScreenProps): React.JSX.Element {
  const submit = useSubmitResponse();
  const update = useUpdateResponse();
  const withdraw = useWithdrawResponse();
  const taskQuery = useTask(taskId);
  const form = useForm<ResponseFormValues>({
    ...responseFormOptions,
    defaultValues: { ...DEFAULT_VALUES, ...initialValues },
  });

  useEffect(() => {
    if (taskQuery.isError) {
      showApiError(taskQuery.error);
    }
  }, [taskQuery.isError, taskQuery.error]);

  return (
    <Screen>
      <Card title="Submit response">
        {taskQuery.data === undefined ? null : (
          <View style={styles.task}>
            <Text style={styles.title}>{taskQuery.data.title}</Text>
            <Text>{`Budget: ${taskQuery.data.budgetMinor} ${taskQuery.data.currency}`}</Text>
            <Text>{`Deadline: ${taskQuery.data.deadlineAt}`}</Text>
          </View>
        )}
        <ScrollView keyboardShouldPersistTaps="handled">
          <Controller
            control={form.control}
            name="proposedPriceMinor"
            render={({ field, fieldState }) => (
              <Field label="Proposed price (minor units)" error={fieldState.error?.message}>
                <TextInput
                  keyboardType="numeric"
                  onChangeText={(text) => {
                    const parsed = Number(text);
                    field.onChange(Number.isFinite(parsed) ? parsed : Number.NaN);
                  }}
                  onBlur={field.onBlur}
                  style={styles.input}
                  value={Number.isFinite(field.value) ? String(field.value) : ''}
                />
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="proposedCompletionAt"
            render={({ field, fieldState }) => (
              <Field label="Proposed completion (UTC ISO 8601)" error={fieldState.error?.message}>
                <TextInput
                  autoCapitalize="none"
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="2027-01-01T12:00:00Z"
                  style={styles.input}
                  value={field.value}
                />
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="message"
            render={({ field, fieldState }) => (
              <Field label="Message" error={fieldState.error?.message}>
                <TextInput
                  multiline
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  style={[styles.input, styles.multiline]}
                  value={field.value}
                />
              </Field>
            )}
          />
          <PrimaryButton
            label={
              submit.isPending || update.isPending
                ? 'Saving…'
                : responseId === undefined
                  ? 'Submit response'
                  : 'Update response'
            }
            disabled={submit.isPending || update.isPending}
            onPress={() => {
              form.handleSubmit((values) => {
                if (responseId === undefined) {
                  submit.mutate({ taskId, input: values }, { onSuccess: onSaved });
                } else {
                  update.mutate({ responseId, taskId, input: values }, { onSuccess: onSaved });
                }
              })();
            }}
          />
          {responseId === undefined ? null : (
            <SecondaryButton
              label="Withdraw response"
              onPress={() => {
                withdraw.mutate({ responseId, taskId }, { onSuccess: onSaved });
              }}
            />
          )}
          <SecondaryButton label="Cancel" onPress={onBack} />
        </ScrollView>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  task: { gap: 4 },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
});
