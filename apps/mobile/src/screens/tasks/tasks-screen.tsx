import {
  PERSONAL_PAGE_SIZE,
  TASK_CATEGORIES,
  TASK_STATUSES,
  type TaskCategory,
  type TaskStatus,
} from '@shared/constants/index.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useMyTasks, usePublishTask, useTasks } from '../../features/tasks/api/use-tasks.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface TasksScreenProps {
  readonly onBack: () => void;
  readonly onOpenForm: () => void;
  readonly onOpenSearch?: () => void;
  readonly onOpenResponses?: (taskId: string) => void;
}

type TaskView = 'open' | 'mine';

export function TasksScreen({
  onBack,
  onOpenForm,
  onOpenSearch,
  onOpenResponses,
}: TasksScreenProps): React.JSX.Element {
  const [view, setView] = useState<TaskView>('open');
  const [keyword, setKeyword] = useState('');
  const [category, setCategory] = useState<TaskCategory | undefined>(undefined);
  const [status, setStatus] = useState<TaskStatus | undefined>(undefined);
  const publish = usePublishTask();

  const openQuery = {
    limit: PERSONAL_PAGE_SIZE,
    ...(keyword.trim().length > 0 ? { keyword: keyword.trim() } : {}),
    ...(category === undefined ? {} : { category }),
  };
  const myQuery = {
    limit: PERSONAL_PAGE_SIZE,
    ...(status === undefined ? {} : { status }),
  };
  const openTasks = useTasks(openQuery);
  const myTasks = useMyTasks(myQuery);
  const query = view === 'open' ? openTasks : myTasks;
  const tasks = query.data?.data ?? [];

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  return (
    <Screen>
      <Card title="Tasks">
        <View style={styles.row}>
          <PrimaryButton label="Open tasks" onPress={() => setView('open')} />
          <SecondaryButton label="My tasks" onPress={() => setView('mine')} />
        </View>
        {view === 'open' ? (
          <View style={styles.filters}>
            <TextInput
              autoCapitalize="none"
              onChangeText={setKeyword}
              placeholder="Search by keyword"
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
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.row}>
              <SecondaryButton label="Any status" onPress={() => setStatus(undefined)} />
              {TASK_STATUSES.map((candidate) => (
                <SecondaryButton
                  key={candidate}
                  label={candidate}
                  onPress={() => setStatus(candidate)}
                />
              ))}
            </View>
          </ScrollView>
        )}
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || query.data === undefined ? (
          <Text>Unable to load tasks.</Text>
        ) : tasks.length === 0 ? (
          <Text>No tasks found.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {tasks.map((task) => (
              <View key={task.id} style={styles.task}>
                <Text style={styles.title}>{task.title}</Text>
                <Text>{task.description}</Text>
                <Text>{`${task.category} · ${task.status}`}</Text>
                <Text>{`Budget: ${task.budgetMinor} ${task.currency}`}</Text>
                <Text>{`Deadline: ${task.deadlineAt}`}</Text>
                {view === 'mine' && task.status === 'DRAFT' ? (
                  <PrimaryButton
                    label={publish.isPending ? 'Publishing…' : 'Publish'}
                    disabled={publish.isPending}
                    onPress={() => {
                      publish.mutate(task.id);
                    }}
                  />
                ) : null}
                {view === 'mine' && onOpenResponses !== undefined ? (
                  <SecondaryButton
                    label="Review responses"
                    onPress={() => {
                      onOpenResponses(task.id);
                    }}
                  />
                ) : null}
              </View>
            ))}
          </ScrollView>
        )}
      </Card>
      {onOpenSearch === undefined ? null : (
        <SecondaryButton label="Find tasks" onPress={onOpenSearch} />
      )}
      <PrimaryButton label="New task" onPress={onOpenForm} />
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  filters: { gap: 8 },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#ffffff',
  },
  list: { maxHeight: 360 },
  task: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
});
