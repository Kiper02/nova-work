import { PERSONAL_PAGE_SIZE, TASK_STATUSES, type TaskStatus } from '@shared/constants/index.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMyTasks, useTask } from '../../features/tasks/api/use-tasks.js';
import { ApiError } from '../../shared/api/api-error.js';
import { extractApiError, showApiError } from '../../shared/api/show-api-error.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface MyTasksScreenProps {
  readonly onBack: () => void;
  readonly onOpenTask: (taskId: string) => void;
  readonly onOpenResponses?: (taskId: string) => void;
}

export interface TaskDetailScreenProps {
  readonly taskId: string;
  readonly onBack: () => void;
  readonly onOpenResponses?: (taskId: string) => void;
}

function serverMessage(error: unknown): string | undefined {
  return extractApiError(error)?.message;
}

function notFoundOrDenied(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 403);
}

function nextAction(status: TaskStatus): string {
  if (status === 'DRAFT') {
    return 'Publish draft';
  }
  if (status === 'OPEN') {
    return 'Review responses';
  }
  if (status === 'IN_DEAL') {
    return 'Open agreement';
  }
  return 'View details';
}

export function MyTasksScreen({
  onBack,
  onOpenTask,
  onOpenResponses,
}: MyTasksScreenProps): React.JSX.Element {
  const [status, setStatus] = useState<TaskStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const query = useMyTasks({
    page,
    limit: PERSONAL_PAGE_SIZE,
    ...(status === undefined ? {} : { status }),
  });
  const meta = query.data?.meta;
  const tasks = query.data?.data ?? [];
  const totalPages = Math.max(1, meta?.totalPages ?? 1);

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <Screen>
      <Card title="My tasks">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.row}>
            <SecondaryButton
              label="Any status"
              onPress={() => {
                setStatus(undefined);
                setPage(1);
              }}
            />
            {TASK_STATUSES.map((candidate) => (
              <SecondaryButton
                key={candidate}
                label={candidate}
                onPress={() => {
                  setStatus(candidate);
                  setPage(1);
                }}
              />
            ))}
          </View>
        </ScrollView>
        <View style={styles.summary}>
          <Text>{`Total: ${meta?.total ?? 0}`}</Text>
          <Text>{`Page ${meta?.page ?? page} of ${totalPages}`}</Text>
        </View>
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || query.data === undefined ? (
          <Text style={styles.error}>
            {serverMessage(query.error) ??
              (notFoundOrDenied(query.error) ? '' : 'Unable to load tasks.')}
          </Text>
        ) : tasks.length === 0 ? (
          <Text>No tasks found.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {tasks.map((task) => (
              <View key={task.id} style={styles.task}>
                <Text style={styles.title}>{task.title}</Text>
                <Text>{`${task.category} · ${task.status}`}</Text>
                <Text>{`Deadline: ${task.deadlineAt}`}</Text>
                {task.responseCount === undefined ? null : (
                  <Text>{`Responses: ${task.responseCount}`}</Text>
                )}
                <Text>{`Next action: ${nextAction(task.status)}`}</Text>
                <View style={styles.actions}>
                  <PrimaryButton label="Open details" onPress={() => onOpenTask(task.id)} />
                  {onOpenResponses === undefined ? null : (
                    <SecondaryButton label="Responses" onPress={() => onOpenResponses(task.id)} />
                  )}
                </View>
              </View>
            ))}
          </ScrollView>
        )}
        <View style={styles.pagination}>
          <PrimaryButton
            label="Previous"
            disabled={page <= 1 || meta?.hasPrev !== true || query.isFetching}
            onPress={() => setPage((current) => Math.max(1, current - 1))}
          />
          <PrimaryButton
            label="Next"
            disabled={meta?.hasNext !== true || query.isFetching}
            onPress={() => setPage((current) => current + 1)}
          />
        </View>
      </Card>
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

export function TaskDetailScreen({
  taskId,
  onBack,
  onOpenResponses,
}: TaskDetailScreenProps): React.JSX.Element {
  const query = useTask(taskId);

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  const task = query.data;

  return (
    <Screen>
      <Card title="Task details">
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || task === undefined ? (
          <Text style={styles.error}>
            {serverMessage(query.error) ??
              (notFoundOrDenied(query.error) ? '' : 'Unable to load task.')}
          </Text>
        ) : (
          <ScrollView style={styles.detail}>
            <Text style={styles.title}>{task.title}</Text>
            <Text>{task.description}</Text>
            <Text>{`Status: ${task.status}`}</Text>
            <Text>{`Category: ${task.category}`}</Text>
            <Text>{`Budget: ${task.budgetMinor} ${task.currency}`}</Text>
            <Text>{`Deadline: ${task.deadlineAt}`}</Text>
            <Text>{`Published: ${task.publishedAt ?? 'not published'}`}</Text>
            {task.responseCount === undefined ? null : (
              <Text>{`Responses: ${task.responseCount}`}</Text>
            )}
            <Text>{`Updated: ${task.updatedAt}`}</Text>
          </ScrollView>
        )}
      </Card>
      {task === undefined || onOpenResponses === undefined ? null : (
        <SecondaryButton label="Responses" onPress={() => onOpenResponses(task.id)} />
      )}
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summary: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  list: { maxHeight: 340 },
  detail: { maxHeight: 420 },
  task: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  error: { color: '#dc2626' },
});
