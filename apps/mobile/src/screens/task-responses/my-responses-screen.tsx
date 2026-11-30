import {
  PERSONAL_PAGE_SIZE,
  TASK_RESPONSE_STATUSES,
  type TaskResponseStatus,
} from '@shared/constants/index.js';
import type { TaskResponseDto } from '@shared/dto/task-response.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useMyResponses } from '../../features/task-responses/api/use-task-responses.js';
import { useTask } from '../../features/tasks/api/use-tasks.js';
import { ApiError } from '../../shared/api/api-error.js';
import { extractApiError, showApiError } from '../../shared/api/show-api-error.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface MyResponsesScreenProps {
  readonly onBack: () => void;
  readonly onOpenResponse: (response: TaskResponseDto) => void;
  readonly onOpenTask?: (taskId: string) => void;
}

export interface ResponseDetailScreenProps {
  readonly response: TaskResponseDto;
  readonly onBack: () => void;
  readonly onOpenTask?: (taskId: string) => void;
}

function serverMessage(error: unknown): string | undefined {
  return extractApiError(error)?.message;
}

function notFoundOrDenied(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 403);
}

function nextAction(status: TaskResponseStatus): string {
  if (status === 'SUBMITTED' || status === 'UPDATED') {
    return 'Update or withdraw response';
  }
  if (status === 'ACCEPTED') {
    return 'Open agreement';
  }
  return 'View only';
}

function TaskTitle({ taskId }: { readonly taskId: string }): React.JSX.Element {
  const query = useTask(taskId);
  return <Text style={styles.title}>{query.data?.title ?? taskId}</Text>;
}

export function MyResponsesScreen({
  onBack,
  onOpenResponse,
  onOpenTask,
}: MyResponsesScreenProps): React.JSX.Element {
  const [status, setStatus] = useState<TaskResponseStatus | undefined>(undefined);
  const [page, setPage] = useState(1);
  const query = useMyResponses({
    page,
    limit: PERSONAL_PAGE_SIZE,
    ...(status === undefined ? {} : { status }),
  });
  const meta = query.data?.meta;
  const responses = query.data?.data ?? [];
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
      <Card title="My responses">
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.row}>
            <SecondaryButton
              label="Any status"
              onPress={() => {
                setStatus(undefined);
                setPage(1);
              }}
            />
            {TASK_RESPONSE_STATUSES.map((candidate) => (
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
              (notFoundOrDenied(query.error) ? '' : 'Unable to load responses.')}
          </Text>
        ) : responses.length === 0 ? (
          <Text>No responses found.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {responses.map((response) => (
              <View key={response.id} style={styles.response}>
                <TaskTitle taskId={response.taskId} />
                <Text>{`Status: ${response.status}`}</Text>
                <Text>{`Price: ${response.proposedPriceMinor} RUB`}</Text>
                <Text>{`Completion: ${response.proposedCompletionAt}`}</Text>
                <Text>{response.message}</Text>
                <Text>{`Submitted: ${response.submittedAt}`}</Text>
                <Text>{`Updated: ${response.updatedAt}`}</Text>
                <Text>{`Next action: ${nextAction(response.status)}`}</Text>
                <View style={styles.actions}>
                  <PrimaryButton label="Open details" onPress={() => onOpenResponse(response)} />
                  {onOpenTask === undefined ? null : (
                    <SecondaryButton
                      label="Open task"
                      onPress={() => onOpenTask(response.taskId)}
                    />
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

export function ResponseDetailScreen({
  response,
  onBack,
  onOpenTask,
}: ResponseDetailScreenProps): React.JSX.Element {
  const taskQuery = useTask(response.taskId);

  useEffect(() => {
    if (taskQuery.isError) {
      showApiError(taskQuery.error);
    }
  }, [taskQuery.isError, taskQuery.error]);

  const task = taskQuery.data;

  return (
    <Screen>
      <Card title="Response details">
        <ScrollView style={styles.detail}>
          {taskQuery.isPending ? (
            <ActivityIndicator />
          ) : taskQuery.isError || task === undefined ? (
            <Text style={styles.error}>
              {serverMessage(taskQuery.error) ??
                (notFoundOrDenied(taskQuery.error) ? '' : 'Unable to load task.')}
            </Text>
          ) : (
            <Text style={styles.title}>{task.title}</Text>
          )}
          <Text>{`Status: ${response.status}`}</Text>
          <Text>{`Price: ${response.proposedPriceMinor} RUB`}</Text>
          <Text>{`Completion: ${response.proposedCompletionAt}`}</Text>
          <Text>{response.message}</Text>
          <Text>{`Submitted: ${response.submittedAt}`}</Text>
          <Text>{`Updated: ${response.updatedAt}`}</Text>
          <Text>{`Next action: ${nextAction(response.status)}`}</Text>
        </ScrollView>
      </Card>
      {onOpenTask === undefined ? null : (
        <SecondaryButton label="Open task" onPress={() => onOpenTask(response.taskId)} />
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
  response: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  pagination: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  error: { color: '#dc2626' },
});
