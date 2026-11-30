import {
  PERSONAL_PAGE_SIZE,
  TASK_RESPONSE_STATUSES,
  type TaskResponseStatus,
} from '@shared/constants/index.js';
import type * as React from 'react';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAcceptResponse } from '../../features/agreements/api/use-agreements.js';
import {
  useRejectResponse,
  useTaskResponses,
} from '../../features/task-responses/api/use-task-responses.js';
import { useTask } from '../../features/tasks/api/use-tasks.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { Card, PrimaryButton, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface OwnerResponsesScreenProps {
  readonly taskId: string;
  readonly onBack: () => void;
  readonly onAccepted: (agreementId: string) => void;
}

interface TermsColumnProps {
  readonly title: string;
  readonly priceMinor: number;
  readonly completionAt: string;
  readonly message: string;
  readonly currency: string;
}

function TermsColumn({
  title,
  priceMinor,
  completionAt,
  message,
  currency,
}: TermsColumnProps): React.JSX.Element {
  return (
    <View style={styles.column}>
      <Text style={styles.columnTitle}>{title}</Text>
      <Text>{`Price: ${priceMinor} ${currency}`}</Text>
      <Text>{`Completion: ${completionAt}`}</Text>
      <Text>{message}</Text>
    </View>
  );
}

export function OwnerResponsesScreen({
  taskId,
  onBack,
  onAccepted,
}: OwnerResponsesScreenProps): React.JSX.Element {
  const [status, setStatus] = useState<TaskResponseStatus | undefined>(undefined);
  const taskQuery = useTask(taskId);
  const responsesQuery = useTaskResponses(taskId, {
    limit: PERSONAL_PAGE_SIZE,
    ...(status === undefined ? {} : { status }),
  });
  const reject = useRejectResponse();
  const accept = useAcceptResponse();

  useEffect(() => {
    if (taskQuery.isError) {
      showApiError(taskQuery.error);
    }
  }, [taskQuery.isError, taskQuery.error]);

  useEffect(() => {
    if (responsesQuery.isError) {
      showApiError(responsesQuery.error);
    }
  }, [responsesQuery.isError, responsesQuery.error]);

  return (
    <Screen>
      <Card title="Task responses">
        {taskQuery.data === undefined ? null : (
          <Text style={styles.title}>{taskQuery.data.title}</Text>
        )}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.row}>
            <SecondaryButton label="Any status" onPress={() => setStatus(undefined)} />
            {TASK_RESPONSE_STATUSES.map((candidate) => (
              <SecondaryButton
                key={candidate}
                label={candidate}
                onPress={() => setStatus(candidate)}
              />
            ))}
          </View>
        </ScrollView>
        {responsesQuery.isPending ? (
          <ActivityIndicator />
        ) : responsesQuery.isError || responsesQuery.data === undefined ? (
          <Text>Unable to load responses.</Text>
        ) : responsesQuery.data.data.length === 0 ? (
          <Text>No responses found.</Text>
        ) : (
          <ScrollView style={styles.list}>
            {responsesQuery.data.data.map((response) => (
              <View key={response.id} style={styles.response}>
                <Text style={styles.title}>{response.performerId}</Text>
                <View style={styles.columns}>
                  <TermsColumn
                    title="Original response"
                    priceMinor={response.proposedPriceMinor}
                    completionAt={response.proposedCompletionAt}
                    message={response.message}
                    currency={taskQuery.data?.currency ?? ''}
                  />
                  {taskQuery.data === undefined ? null : (
                    <TermsColumn
                      title="Final terms"
                      priceMinor={taskQuery.data.budgetMinor}
                      completionAt={taskQuery.data.deadlineAt}
                      message={taskQuery.data.description}
                      currency={taskQuery.data.currency}
                    />
                  )}
                </View>
                <Text>{`Status: ${response.status}`}</Text>
                <Text>{`Submitted: ${response.submittedAt}`}</Text>
                <Text>{`Updated: ${response.updatedAt}`}</Text>
                {response.status === 'SUBMITTED' || response.status === 'UPDATED' ? (
                  <View style={styles.actions}>
                    <PrimaryButton
                      label={accept.isPending ? 'Accepting…' : 'Accept'}
                      disabled={accept.isPending || reject.isPending}
                      onPress={() => {
                        accept.mutate(
                          { responseId: response.id, taskId },
                          { onSuccess: (agreement) => onAccepted(agreement.id) },
                        );
                      }}
                    />
                    <SecondaryButton
                      label="Reject"
                      onPress={() => {
                        reject.mutate({ responseId: response.id, taskId });
                      }}
                    />
                  </View>
                ) : null}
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
  list: { maxHeight: 360 },
  response: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderColor: '#e2e8f0' },
  title: { fontSize: 16, fontWeight: '600', color: '#0f172a' },
  columns: { flexDirection: 'row', gap: 12 },
  column: { flex: 1, gap: 4 },
  columnTitle: { fontSize: 14, fontWeight: '600', color: '#334155' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
