import type { StatusEventDto } from '@shared/dto/agreement.js';
import type * as React from 'react';
import { useEffect } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useAgreement } from '../../features/agreements/api/use-agreements.js';
import { showApiError } from '../../shared/api/show-api-error.js';
import { Card, Screen, SecondaryButton } from '../../shared/ui/primitives.js';

export interface AgreementReviewScreenProps {
  readonly agreementId: string;
  readonly onBack: () => void;
  readonly onOpenProgress: () => void;
}

function statusEventText(event: StatusEventDto): string {
  const reason = event.reason === null ? '' : ` · Reason: ${event.reason}`;
  return `${event.fromStatus ?? 'created'} → ${event.toStatus} · ${event.actorId} · ${event.occurredAt}${reason}`;
}

export function AgreementReviewScreen({
  agreementId,
  onBack,
  onOpenProgress,
}: AgreementReviewScreenProps): React.JSX.Element {
  const query = useAgreement(agreementId);

  useEffect(() => {
    if (query.isError) {
      showApiError(query.error);
    }
  }, [query.isError, query.error]);

  const agreement = query.data;

  return (
    <Screen>
      <Card title="Agreement review">
        {query.isPending ? (
          <ActivityIndicator />
        ) : query.isError || agreement === undefined ? (
          <Text>Unable to load agreement.</Text>
        ) : (
          <ScrollView>
            <Text style={styles.title}>{agreement.reference}</Text>
            <Text>{`Status: ${agreement.status}`}</Text>
            <Text>{`Customer: ${agreement.customerId}`}</Text>
            <Text>{`Performer: ${agreement.performerId}`}</Text>
            <Text>{`Task: ${agreement.taskId}`}</Text>
            <Text>{`Response: ${agreement.responseId}`}</Text>
            <Text>{`Customer confirmed: ${agreement.customerConfirmedAt ?? 'pending'}`}</Text>
            <Text>{`Performer confirmed: ${agreement.performerConfirmedAt ?? 'pending'}`}</Text>
            <Text>{`Completion submitted: ${agreement.completionSubmittedAt ?? 'pending'}`}</Text>
            <Text>{`Completed: ${agreement.completedAt ?? 'pending'}`}</Text>
            {agreement.cancelledAt === null ? null : (
              <Text>{`Cancelled: ${agreement.cancelledAt}`}</Text>
            )}
            {agreement.cancellationReason === null ? null : (
              <Text>{`Cancellation reason: ${agreement.cancellationReason}`}</Text>
            )}
            <View style={styles.columns}>
              <View style={styles.column}>
                <Text style={styles.columnTitle}>Original response terms</Text>
                <Text>{`Price: ${agreement.responsePriceMinor} ${agreement.currency}`}</Text>
                <Text>{`Completion: ${agreement.responseCompletionAt}`}</Text>
                <Text>{agreement.responseMessage}</Text>
              </View>
              <View style={styles.column}>
                <Text style={styles.columnTitle}>Final agreement terms</Text>
                <Text>{`Scope: ${agreement.scope}`}</Text>
                <Text>{`Amount: ${agreement.amountMinor} ${agreement.currency}`}</Text>
                <Text>{`Completion target: ${agreement.completionTargetAt}`}</Text>
              </View>
            </View>
            <Text style={styles.sectionTitle}>Status history</Text>
            {agreement.statusEvents.length === 0 ? (
              <Text>No status events yet.</Text>
            ) : (
              agreement.statusEvents.map((event, index) => (
                <Text key={`${event.occurredAt}-${index}`}>{statusEventText(event)}</Text>
              ))
            )}
          </ScrollView>
        )}
      </Card>
      <SecondaryButton label="Open progress" onPress={onOpenProgress} />
      <SecondaryButton label="Back" onPress={onBack} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 18, fontWeight: '600', color: '#0f172a' },
  columns: { flexDirection: 'row', gap: 12 },
  column: { flex: 1, gap: 4 },
  columnTitle: { fontSize: 14, fontWeight: '600', color: '#334155' },
  sectionTitle: { fontSize: 14, fontWeight: '600', color: '#334155', marginTop: 12 },
});
