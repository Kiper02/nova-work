import { TASK_CATEGORIES } from '@shared/constants/index.js';
import { createTaskSchema } from '@shared/schemas/task.js';
import type * as React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import type { z } from 'zod';
import { taskFormOptions, useCreateTask } from '../../features/tasks/api/use-tasks.js';
import { Card, Field, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface TaskFormScreenProps {
  readonly onBack: () => void;
  readonly onSaved: () => void;
}

type TaskFormValues = z.input<typeof createTaskSchema>;

const DEFAULT_VALUES: TaskFormValues = {
  title: '',
  description: '',
  category: 'DEVELOPMENT',
  budgetMinor: 0,
  deadlineAt: '',
};

export function TaskFormScreen({ onBack, onSaved }: TaskFormScreenProps): React.JSX.Element {
  const createTask = useCreateTask();
  const form = useForm<TaskFormValues>({
    ...taskFormOptions,
    defaultValues: DEFAULT_VALUES,
  });

  return (
    <Screen>
      <Card title="New task">
        <ScrollView keyboardShouldPersistTaps="handled">
          <Controller
            control={form.control}
            name="title"
            render={({ field, fieldState }) => (
              <Field label="Title" error={fieldState.error?.message}>
                <TextInput
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  style={styles.input}
                  value={field.value}
                />
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="description"
            render={({ field, fieldState }) => (
              <Field label="Description" error={fieldState.error?.message}>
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
          <Controller
            control={form.control}
            name="category"
            render={({ field, fieldState }) => (
              <Field label="Category" error={fieldState.error?.message}>
                <View style={styles.categories}>
                  {TASK_CATEGORIES.map((candidate) => (
                    <Pressable
                      key={candidate}
                      accessibilityRole="button"
                      onPress={() => {
                        field.onChange(candidate);
                      }}
                      style={[
                        styles.category,
                        field.value === candidate ? styles.categorySelected : undefined,
                      ]}
                    >
                      <Text style={styles.categoryText}>{candidate}</Text>
                    </Pressable>
                  ))}
                </View>
              </Field>
            )}
          />
          <Controller
            control={form.control}
            name="budgetMinor"
            render={({ field, fieldState }) => (
              <Field label="Budget (minor units)" error={fieldState.error?.message}>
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
            name="deadlineAt"
            render={({ field, fieldState }) => (
              <Field label="Deadline (UTC ISO 8601)" error={fieldState.error?.message}>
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
          <PrimaryButton
            label={createTask.isPending ? 'Saving…' : 'Save draft'}
            disabled={createTask.isPending}
            onPress={() => {
              form.handleSubmit((values) => {
                createTask.mutate(values, { onSuccess: onSaved });
              })();
            }}
          />
          <SecondaryButton label="Cancel" onPress={onBack} />
        </ScrollView>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  multiline: { minHeight: 96, textAlignVertical: 'top' },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  category: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#cbd5e1',
  },
  categorySelected: { backgroundColor: '#0f172a', borderColor: '#0f172a' },
  categoryText: { color: '#334155' },
});
