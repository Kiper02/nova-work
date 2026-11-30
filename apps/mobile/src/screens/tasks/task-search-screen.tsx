import { PERSONAL_PAGE_SIZE, TASK_CATEGORIES, type TaskCategory } from '@shared/constants/index.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useTasks } from '../../features/tasks/api/use-tasks.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface TaskSearchScreenProps {
  readonly onBack: () => void;
  readonly onOpenResponse: (taskId: string) => void;
}

function optionalPositiveInteger(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return undefined;
  }
  const parsed = Number(trimmed);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : undefined;
}

export function TaskSearchScreen({
  onBack,
  onOpenResponse,
}: TaskSearchScreenProps): React.JSX.Element {
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<TaskCategory | undefined>(undefined);
  const [minBudget, setMinBudget] = useState('');
  const [maxBudget, setMaxBudget] = useState('');
  const [deadlineBefore, setDeadlineBefore] = useState('');

  const minBudgetMinor = optionalPositiveInteger(minBudget);
  const maxBudgetMinor = optionalPositiveInteger(maxBudget);
  const trimmedDeadline = deadlineBefore.trim();
  const trimmedKeyword = keyword.trim();

  const query = {
    limit: PERSONAL_PAGE_SIZE,
    ...(trimmedKeyword.length === 0 ? {} : { keyword: trimmedKeyword }),
    ...(category === undefined ? {} : { category }),
    ...(minBudgetMinor === undefined ? {} : { minBudgetMinor }),
    ...(maxBudgetMinor === undefined ? {} : { maxBudgetMinor }),
    ...(trimmedDeadline.length === 0 ? {} : { deadlineBefore: trimmedDeadline }),
  };
  const tasksQuery = useTasks(query);

  useEffect(() => {
    if (tasksQuery.isError) {
      showApiError(tasksQuery.error);
    }
  }, [tasksQuery.isError, tasksQuery.error]);

  return (
    <Screen>
      <Card title="Find tasks">
        <TextInput
          autoCapitalize="none"
          onChangeText={setKeyword}
          placeholder="Keyword"
          style={styles.input}
          value={keyword}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.row}>
            <SecondaryButton label="Any category" onPress={() => setCategory(undefined)} />
            {TASK_CATEGORIES.map((candidate) => (
              <SecondaryButton
                key={candidate}
                label={candidate}
                onPress={() => setCategory(candidate)}
              />
            ))}
          </View>
        </ScrollView>
        <View style={styles.row}>
          <TextInput
            keyboardType="numeric"
            onChangeText={setMinBudget}
            placeholder="Min budget (minor)"
            style={[styles.input, styles.flex]}
            value={minBudget}
          />
          <TextInput
            keyboardType="numeric"
            onChangeText={setMaxBudget}
            placeholder="Max budget (minor)"
            style={[styles.input, styles.flex]}
            value={maxBudget}
          />
        </View>
        <TextInput
          autoCapitalize="none"
          onChangeText={setDeadlineBefore}
          placeholder="Deadline before (UTC ISO 8601)"
          style={styles.input}
          value={deadlineBefore}
        />
        {tasksQuery.isPending ? (
          <ActivityIndicator />
        ) : tasksQuery.isError || tasksQuery.data === undefined ? (
          <Text>Unable to load tasks.</Text>
        ) : tasksQuery.data.data.length === 0 ? (
          <Text>No tasks found.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {tasksQuery.data.data.map((task) => (
              <View key={task.id} style={styles.task}>
                <Text style={styles.title}>{task.title}</Text>
                <Text>{task.description}</Text>
                <Text>{`${task.category} · ${task.status}`}</Text>
                <Text>{`Budget: ${task.budgetMinor} ${task.currency}`}</Text>
                <Text>{`Deadline: ${task.deadlineAt}`}</Text>
                <PrimaryButton label="Respond" onPress={() => onOpenResponse(task.id)} />
              </View>
            ))}
          </ScrollView>
        )}
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  flex: { flexGrow: 1, flexBasis: 140 },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  list: { maxHeight: 320 },
  task: { gap: 6, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
});
